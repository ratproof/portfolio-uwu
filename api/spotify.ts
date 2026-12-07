// Vercel function: turns an album / track / artist name into its real Spotify link.
// Runs server-side so the Spotify client secret never reaches the browser.
//
// GET /api/spotify?type=album|track|artist&name=...&artist=...
// -> { "url": "https://open.spotify.com/album/..." }  (url is null when nothing matches)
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

async function search(kind: Kind, q: string, token: string): Promise<string | null> {
  const params = new URLSearchParams({ q, type: kind, limit: "1" });
  const res = await fetch(`https://api.spotify.com/v1/search?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Spotify search error ${res.status}`);
  const json = (await res.json()) as Record<string, { items?: Array<{ external_urls?: { spotify?: string } }> }>;
  return json[`${kind}s`]?.items?.[0]?.external_urls?.spotify ?? null;
}

// Spotify's field filters need plain quotes only.
const clean = (s: string) => s.replace(/"/g, "");

async function resolve(kind: Kind, name: string, artist: string): Promise<string | null> {
  const token = await getToken();
  if (kind === "artist") return search("artist", name, token);

  // Exact field match first, then a looser plain-text search as a fallback.
  const exact = artist
    ? `${kind}:"${clean(name)}" artist:"${clean(artist)}"`
    : `${kind}:"${clean(name)}"`;
  return (await search(kind, exact, token)) ?? (await search(kind, `${name} ${artist}`.trim(), token));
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
      const url = await resolve(kind, name, artist);
      // Links basically never change, so let Vercel's CDN keep them for a day.
      return json({ url }, 200, "public, s-maxage=86400, stale-while-revalidate=604800");
    } catch (e) {
      return json({ url: null, error: e instanceof Error ? e.message : "failed" }, 502, "no-store");
    }
  },
};
