import { useEffect, useRef, useState } from "react";
import { lastfm } from "../lastfmConfig";
import { trackCover } from "../lib/art";
import type { SpotifyData } from "../lib/lanyard";
import { spotifyLookup } from "../lib/spotify";

export type Item = {
  name: string;
  artist: string;
  url: string;
  image: string | null;
  plays: number | null;
};

export type TopArtist = { name: string; url: string; image: string | null; plays: number };

export type Stats = {
  scrobbles: number;
  artists: number;
  albums: number;
  tracks: number;
  since: number | null; // unix seconds
  topArtists: TopArtist[];
};

export type MusicData = {
  albums: Item[];
  tracks: Item[];
  loved: Item[];
  stats: Stats;
};

// Last.fm returns one of these star images when it has no real cover.
const PLACEHOLDERS = [
  "2a96cbd8b46e442fc41c2b86b821562f", // current star
  "2a96cbd8b46e442fc41c2b86b9fce40e", // older stars
  "c6f59c1e5e7240a4c0d427abd71f3dbb",
];

async function call(method: string, extra: Record<string, string> = {}, signal?: AbortSignal) {
  const params = new URLSearchParams({
    method,
    user: lastfm.user,
    api_key: lastfm.apiKey,
    format: "json",
    ...extra,
  });
  const res = await fetch(`https://ws.audioscrobbler.com/2.0/?${params.toString()}`, { signal });
  const json = await res.json();
  if (!res.ok || json.error) throw new Error(json.message ?? `Last.fm error ${res.status}`);
  return json;
}

function pickImage(images: Array<{ "#text"?: string }> | undefined): string | null {
  if (!images || images.length === 0) return null;
  const src = images[images.length - 1]?.["#text"];
  if (!src || PLACEHOLDERS.some((h) => src.includes(h))) return null;
  return src;
}

// Last.fm doesn't give Spotify links, so link to a Spotify search for the item.
// This needs no API key and lands on the right result.
function spotifyUrl(kind: "albums" | "tracks" | "artists", ...parts: string[]): string {
  const q = parts.filter(Boolean).join(" ");
  return `https://open.spotify.com/search/${encodeURIComponent(q)}/${kind}`;
}

function toItem(x: any, kind: "albums" | "tracks"): Item {
  const n = x.playcount !== undefined ? Number(x.playcount) : NaN;
  const name = String(x.name ?? "");
  const artist = String(x.artist?.name ?? x.artist?.["#text"] ?? "");
  return {
    name,
    artist,
    url: spotifyUrl(kind, name, artist),
    image: pickImage(x.image),
    plays: Number.isFinite(n) ? n : null,
  };
}

// Swap the search-link fallbacks and other covers for the real Spotify links and covers
// where /api/spotify can find them.
async function upgradeLinks(d: MusicData): Promise<MusicData> {
  const items = (list: Item[], kind: "album" | "track") =>
    Promise.all(
      list.map(async (x) => {
        const s = await spotifyLookup(kind, x.name, x.artist);
        return { ...x, url: s?.url ?? x.url, image: s?.image ?? x.image };
      }),
    );
  const [albums, tracks, loved, topArtists] = await Promise.all([
    items(d.albums, "album"),
    items(d.tracks, "track"),
    items(d.loved, "track"),
    Promise.all(
      d.stats.topArtists.map(async (a) => {
        const s = await spotifyLookup("artist", a.name);
        return { ...a, url: s?.url ?? a.url, image: s?.image ?? a.image };
      }),
    ),
  ]);
  return { ...d, albums, tracks, loved, stats: { ...d.stats, topArtists } };
}

export type RecentTrack = {
  name: string;
  artist: string;
  url: string;
  image: string | null;
  playing: boolean;
  at: number | null; // unix seconds, when it was played
  scrobbles: number | null; // your total, which goes up as songs finish
  start: number | null; // when the song began (ms), if we know. Lyrics need it to stay in time
  length: number | null; // seconds
};

// Last.fm can't tell the page when a song starts, so ask it every second. That's well inside its
// limit of 5 requests a second, and it only happens while a page that shows it is on screen.
const POLL = 1000;

// Roughly how long after a song starts Last.fm shows it (ms). A guess: raise it if lyrics run late.
const LASTFM_DELAY = 2000;

// Remembered between visits to the page, so the card is never empty when you come back to it.
let latest: RecentTrack | null = null;

/**
 * What's playing right now, or the last thing that was.
 * Discord sends song changes the instant they happen, so it wins when it shares your Spotify
 * (Discord settings > Connections > Spotify > display as status). Otherwise it's Last.fm.
 */
export function useNowPlaying(spotify: SpotifyData | null): RecentTrack | null {
  const recent = useRecentTrack(spotify ? 5 * POLL : POLL);
  if (!spotify) return recent;
  return {
    name: spotify.song,
    artist: spotify.artist.replace(/; /g, ", "),
    url: `https://open.spotify.com/track/${spotify.track_id}`,
    image: spotify.album_art_url,
    playing: true,
    at: null,
    scrobbles: recent?.scrobbles ?? null,
    start: spotify.timestamps?.start ?? null,
    length: spotify.timestamps ? (spotify.timestamps.end - spotify.timestamps.start) / 1000 : null,
  };
}

/** The latest track on Last.fm, checked every `pace` ms. */
function useRecentTrack(pace: number): RecentTrack | null {
  const every = useRef(pace);
  every.current = pace;
  const [track, setTrack] = useState<RecentTrack | null>(latest);

  useEffect(() => {
    let stopped = false;
    let busy = false;
    let fails = 0;
    let shown = "";
    let answered = 0; // when Last.fm last answered
    let stops = 0;
    let timer: number | undefined;

    const show = (next: RecentTrack) => {
      latest = next;
      if (!stopped) setTrack(next);
    };

    const check = async () => {
      // give up on a stuck request so it can't hold up the next ones
      const signal = AbortSignal.timeout?.(8000);
      const json = await call("user.getrecenttracks", { limit: "1" }, signal);
      const list = json.recenttracks?.track;
      const x = Array.isArray(list) ? list[0] : list;
      if (!x || stopped) return;
      const sinceLast = Date.now() - answered;
      answered = Date.now();

      const name = String(x.name ?? "");
      const artist = String(x.artist?.["#text"] ?? "");
      const playing = x["@attr"]?.nowplaying === "true";
      const at = Number(x.date?.uts) || null;

      // Between two songs Last.fm often says nothing is playing for a second. Wait until it's sure.
      stops = playing ? 0 : stops + 1;
      if (latest?.playing && stops > 0 && stops < 3) return;

      const scrobbles = Number(json.recenttracks["@attr"]?.total) || null;

      // Only redraw when something changed. The minute keeps "5 min ago" counting up.
      const minute = playing ? "" : Math.floor(Date.now() / 60_000);
      const key = [name, artist, playing, at, scrobbles, minute].join("|");
      if (key === shown) return;
      shown = key;

      // Show the song straight away, then fill in what has to be looked up.
      const isSame = (t: RecentTrack | null) => t?.name === name && t.artist === artist;
      const before = isSame(latest) ? latest : null;
      const cover = before?.image ?? pickImage(x.image);
      const url = before?.url ?? spotifyUrl("tracks", name, artist);
      // Last.fm doesn't say how far into a song you are, so we only know when we saw it start.
      let start = playing ? (before?.start ?? null) : null;
      if (playing && !before && sinceLast < 4000) start = Date.now() - LASTFM_DELAY;
      show({ name, artist, url, image: cover, playing, at, scrobbles, start, length: before?.length ?? null });

      if (start !== null && !before) {
        void call("track.getInfo", { track: name, artist }).then((info) => {
          const length = Number(info.track?.duration) / 1000 || null;
          if (latest && isSame(latest)) show({ ...latest, length });
        }, () => {});
      }

      void spotifyLookup("track", name, artist).then(async (hit) => {
        const image = cover ?? hit?.image ?? (await trackCover(artist, name));
        // the next song may have started by now
        if (latest && isSame(latest)) show({ ...latest, url: hit?.url ?? latest.url, image });
      });
    };

    const loop = async () => {
      window.clearTimeout(timer);
      if (busy || stopped || document.hidden) return;
      busy = true;
      const started = Date.now();
      try {
        await check();
        fails = 0;
      } catch {
        // Keep what's there and ask less and less often until Last.fm answers again.
        fails += 1;
      }
      busy = false;
      const wait = Math.min(every.current * 2 ** fails, 30_000) - (Date.now() - started);
      if (!stopped) timer = window.setTimeout(loop, Math.max(wait, 250));
    };

    void loop();
    // It pauses in a background tab and catches up the moment you're back.
    document.addEventListener("visibilitychange", loop);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", loop);
    };
  }, []);

  return track;
}

// Kept while the site is open, so the list is there right away when you come back to the home page.
let before: Item[] = [];

/** The songs from before the one that's on, newest first and each only once. */
export function useHistory(current: string | null): Item[] {
  const [songs, setSongs] = useState<Item[]>(before);

  useEffect(() => {
    if (current === null) return;
    let cancelled = false;
    call("user.getrecenttracks", { limit: "50" })
      .then((json) => {
        const seen = new Set([current.toLowerCase()]);
        before = [json.recenttracks?.track ?? []]
          .flat()
          .map((x: any) => toItem(x, "tracks"))
          .filter(({ name }) => {
            const id = name.toLowerCase();
            return !seen.has(id) && seen.add(id);
          })
          .slice(0, 8);
        if (!cancelled) setSongs(before);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [current]);

  return songs;
}

// Kept while the site is open, so coming back to the music page doesn't load it all again.
let saved: MusicData | null = null;

export function useLastfm() {
  const [data, setData] = useState<MusicData | null>(saved);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (lastfm.apiKey.startsWith("YOUR_") || lastfm.user.startsWith("YOUR_")) {
      setError("Add your Last.fm username and API key in src/lastfmConfig.ts.");
      return;
    }

    if (saved) return;

    let cancelled = false;
    const period = lastfm.period;

    Promise.all([
      call("user.gettopalbums", { period, limit: String(lastfm.albumCount) }),
      call("user.gettoptracks", { period, limit: String(lastfm.trackCount) }),
      call("user.getlovedtracks", { limit: String(lastfm.trackCount) }),
      call("user.gettopartists", { period, limit: "5" }),
      call("user.getinfo"),
    ])
      .then(([albums, tracks, loved, artists, info]) => {
        if (cancelled) return;
        const u = info.user ?? {};
        const since = Number(u.registered?.unixtime);
        const next: MusicData = {
          albums: (albums.topalbums?.album ?? []).map((x: any) => toItem(x, "albums")),
          tracks: (tracks.toptracks?.track ?? []).map((x: any) => toItem(x, "tracks")),
          loved: (loved.lovedtracks?.track ?? []).map((x: any) => toItem(x, "tracks")),
          stats: {
            scrobbles: Number(u.playcount ?? 0),
            artists: Number(u.artist_count ?? 0),
            albums: Number(u.album_count ?? 0),
            tracks: Number(u.track_count ?? 0),
            since: Number.isFinite(since) ? since : null,
            topArtists: (artists.topartists?.artist ?? []).map((a: any) => ({
              name: String(a.name ?? ""),
              url: spotifyUrl("artists", String(a.name ?? "")),
              image: null,
              plays: Number(a.playcount ?? 0),
            })),
          },
        };
        // Show everything right away with search links, then upgrade to exact links.
        setData(next);
        upgradeLinks(next).then((better) => {
          saved = better;
          if (!cancelled) setData(better);
        });
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Couldn't reach Last.fm.");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { data, error };
}
