// Vercel function: turns an album / track / artist name into its real Spotify link and cover.
// Runs server-side so the Spotify client secret never reaches the browser.
//
// GET /api/spotify?type=album|track|artist&name=...&artist=...
// -> { "url": "https://open.spotify.com/album/...", "image": "https://i.scdn.co/image/..." }
//    (both are null when nothing matches)
//
// Credentials come from api/spotifyConfig.ts (or SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET env vars).

import { spotifyConfig } from "./spotifyConfig.js";

declare const process: { env: Record<string, string | undefined> };

// Treat the "YOUR_..." placeholders as not set.
const real = (v: string) => (v.startsWith("YOUR_") ? undefined : v);

type Kind = "album" | "track" | "artist";

let cached: { value: string; expires: number } | null = null;

async function getToken(): Promise<string> {
  if (cached && cached.expires > Date.now() + 30_000) return cached.value;

  // Env vars win if set, otherwise use the values in api/spotifyConfig.ts.
  const id = process.env.SPOTIFY_CLIENT_ID || real(spotifyConfig.clientId);
  const secret = process.env.SPOTIFY_CLIENT_SECRET || real(spotifyConfig.clientSecret);
  if (!id || !secret) throw new Error("Add your Spotify client ID and secret in api/spotifyConfig.ts");

  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${btoa(`${id}:${secret}`)}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  if (!res.ok) throw new Error(`Spotify token error ${res.status}`);
  const json = (await res.json()) as { access_token: string; expires_in: number };
  cached = { value: json.access_token, expires: Date.now() + json.expires_in * 1000 };
  return cached.value;
}

type Img = { url?: string };
type SpotifyItem = {
  external_urls?: { spotify?: string };
  images?: Img[]; // albums and artists, largest first (640px, 300px, 64px)
  album?: { images?: Img[] }; // tracks carry their album's cover
};
type Hit = { url: string | null; image: string | null };

function pickImage(kind: Kind, item: SpotifyItem): string | null {
  const imgs = (kind === "track" ? item.album?.images : item.images) ?? [];
  // Album covers are shown big, so take the 640px one; thumbnails are fine with 300px.
  const img = kind === "album" ? imgs[0] : (imgs[1] ?? imgs[0]);
  return img?.url ?? null;
}

async function search(kind: Kind, q: string, token: string): Promise<Hit | null> {
  const params = new URLSearchParams({ q, type: kind, limit: "1" });
  const res = await fetch(`https://api.spotify.com/v1/search?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Spotify search error ${res.status}`);
  const json = (await res.json()) as Record<string, { items?: SpotifyItem[] }>;
  const item = json[`${kind}s`]?.items?.[0];
  if (!item) return null;
  return { url: item.external_urls?.spotify ?? null, image: pickImage(kind, item) };
}

// Spotify's field filters need plain quotes only.
const clean = (s: string) => s.replace(/"/g, "");

async function resolve(kind: Kind, name: string, artist: string): Promise<Hit> {
  const token = await getToken();
  const none: Hit = { url: null, image: null };
  if (kind === "artist") return (await search("artist", name, token)) ?? none;

  // Exact field match first, then a looser plain-text search as a fallback.
  const exact = artist
    ? `${kind}:"${clean(name)}" artist:"${clean(artist)}"`
    : `${kind}:"${clean(name)}"`;
  return (
    (await search(kind, exact, token)) ??
    (await search(kind, `${name} ${artist}`.trim(), token)) ??
    none
  );
}

function json(body: unknown, status: number, cache: string): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": cache },
  });
}

export default {
  async fetch(request: Request): Promise<Response> {
    const u = new URL(request.url);
    const kind = u.searchParams.get("type") as Kind | null;
    const name = (u.searchParams.get("name") ?? "").trim();
    const artist = (u.searchParams.get("artist") ?? "").trim();

    if (!kind || !["album", "track", "artist"].includes(kind) || !name) {
      return json({ error: "Need type (album|track|artist) and name." }, 400, "no-store");
    }

    try {
      const hit = await resolve(kind, name, artist);
      // Links and covers basically never change, so let Vercel's CDN keep them for a day.
      return json(hit, 200, "public, s-maxage=86400, stale-while-revalidate=604800");
    } catch (e) {
      const error = e instanceof Error ? e.message : "failed";
      return json({ url: null, image: null, error }, 502, "no-store");
    }
  },
};
