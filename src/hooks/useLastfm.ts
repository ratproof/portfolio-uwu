import { useEffect, useState } from "react";
import { lastfm } from "../lastfmConfig";
import { trackCover } from "../lib/art";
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

async function call(method: string, extra: Record<string, string> = {}) {
  const params = new URLSearchParams({
    method,
    user: lastfm.user,
    api_key: lastfm.apiKey,
    format: "json",
    ...extra,
  });
  const res = await fetch(`https://ws.audioscrobbler.com/2.0/?${params.toString()}`);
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
};

const REFRESH = 30_000;

/** What's playing right now, or the last thing that was. Checks again every 30 seconds. */
export function useRecentTrack(): RecentTrack | null {
  const [track, setTrack] = useState<RecentTrack | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (document.visibilityState === "hidden") return;
      const json = await call("user.getrecenttracks", { limit: "1" });
      const list = json.recenttracks?.track;
      const x = Array.isArray(list) ? list[0] : list;
      if (!x) return;
      const name = String(x.name ?? "");
      const artist = String(x.artist?.["#text"] ?? "");
      const hit = await spotifyLookup("track", name, artist);
      const image = hit?.image ?? pickImage(x.image) ?? (await trackCover(artist, name));
      const at = Number(x.date?.uts);
      if (cancelled) return;
      setTrack({
        name,
        artist,
        url: hit?.url ?? spotifyUrl("tracks", name, artist),
        image,
        playing: x["@attr"]?.nowplaying === "true",
        at: Number.isFinite(at) ? at : null,
      });
    };

    // It's an extra, so if Last.fm doesn't answer just keep what's there.
    const refresh = () => void load().catch(() => {});
    refresh();
    const timer = window.setInterval(refresh, REFRESH);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  return track;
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
