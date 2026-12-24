// Vercel function: finds the song you're playing on YouTube, for "listen along" (src/lib/listen.ts).
//
// GET /api/youtube?track=<Spotify track id>
// -> { "ids": ["...", "..."] }   best match first, empty when YouTube has no version with the same length
//
// It only looks up what you're playing right now. YouTube allows about 100 searches a day, so this
// way nobody else can use them up. Answers are kept by Vercel, so a song is only searched once.
//
// Needs a YouTube Data API v3 key in the YOUTUBE_API_KEY env var. Without one the site hides the button.

import { config } from "../src/config.js";

declare const process: { env: Record<string, string | undefined> };

type Song = { track_id: string; song: string; artist: string; timestamps?: { start: number; end: number } };
type Found = { id: string; title: string; channel: string; seconds: number };

const API = "https://www.googleapis.com/youtube/v3";

async function get(url: string): Promise<any> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${new URL(url).hostname} error ${res.status}`);
  return res.json();
}

/** Letters and numbers only, so "M.F.U." and "m.f.u" are the same. */
const plain = (s: string) => s.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

/** The name without extras like "(feat. X)", "[Remix]" and "- Remastered 1999". */
const short = (s: string) => s.replace(/\s*[([].*?[)\]]/g, "").replace(/\s+-\s+.*$/, "").trim() || s;

/** YouTube writes lengths as "PT3M20S". */
function seconds(iso: string): number {
  const [, h, m, s] = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/) ?? [];
  return Number(h ?? 0) * 3600 + Number(m ?? 0) * 60 + Number(s ?? 0);
}

const OTHER_VERSION = /\b(cover|karaoke|instrumental|nightcore|sped up|slowed|reverb|8d|live|remix|reaction|lesson|tutorial)\b/gi;

export function pick(song: { name: string; length: number }, found: Found[]): string[] {
  const own = song.name.toLowerCase();
  // "Artist - Topic" channels have the same recording as Spotify, without a video intro
  const topic = (v: Found) => (v.channel.endsWith(" - Topic") ? 0 : 1);
  const off = (v: Found) => Math.abs(v.seconds - song.length);
  return found
    .filter((v) => off(v) <= 3) // another length is another version, and the lyrics would be out of time
    .filter((v) => plain(v.title).includes(plain(short(song.name))))
    .filter((v) => (v.title.match(OTHER_VERSION) ?? []).every((word) => own.includes(word.toLowerCase())))
    .sort((a, b) => topic(a) - topic(b) || off(a) - off(b))
    .slice(0, 3)
    .map((v) => v.id);
}

async function find(song: Song, length: number, key: string): Promise<string[]> {
  const search = new URLSearchParams({
    part: "snippet",
    type: "video",
    videoEmbeddable: "true",
    videoSyndicated: "true",
    maxResults: "15",
    q: `${song.song} ${song.artist.replace(/; /g, " ")}`,
    key,
  });
  const hits = ((await get(`${API}/search?${search}`)).items ?? []).map((x: any) => x.id?.videoId).filter(Boolean);
  if (hits.length === 0) return [];
  // the search doesn't say how long the videos are
  const details = new URLSearchParams({ part: "snippet,contentDetails", id: hits.join(","), key });
  const videos = ((await get(`${API}/videos?${details}`)).items ?? []).map((x: any) => ({
    id: String(x.id),
    title: String(x.snippet?.title ?? ""),
    channel: String(x.snippet?.channelTitle ?? ""),
    seconds: seconds(String(x.contentDetails?.duration ?? "")),
  }));
  return pick({ name: song.song, length }, videos);
}

function json(body: unknown, status: number, cache: string): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": cache },
  });
}

export default {
  async fetch(request: Request): Promise<Response> {
    const track = new URL(request.url).searchParams.get("track");
    const key = process.env.YOUTUBE_API_KEY;
    if (!track) return json({ error: "Need track." }, 400, "no-store");
    if (!key) return json({ error: "Add YOUTUBE_API_KEY to use this." }, 501, "no-store");

    try {
      const presence = await get(`https://api.lanyard.rest/v1/users/${config.discordId}`);
      const song: Song | null = presence.data?.spotify ?? null;
      if (song?.track_id !== track || !song.timestamps) return json({ error: "Not playing." }, 404, "no-store");

      const ids = await find(song, (song.timestamps.end - song.timestamps.start) / 1000, key);
      return json({ ids }, 200, `public, s-maxage=${ids.length ? 14 * 86400 : 86400}`);
    } catch (e) {
      return json({ error: e instanceof Error ? e.message : "failed" }, 503, "no-store");
    }
  },
};
