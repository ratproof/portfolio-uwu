// Looks up real Spotify links and covers through our /api/spotify function.
// Resolves to null if the function isn't available (e.g. plain `vite` dev) or finds nothing,
// so callers can keep their fallback link and image.

type Kind = "album" | "track" | "artist";

export type SpotifyHit = { url: string | null; image: string | null };

const cache = new Map<string, Promise<SpotifyHit | null>>();

export function spotifyLookup(kind: Kind, name: string, artist = ""): Promise<SpotifyHit | null> {
  const key = `${kind}|${name}|${artist}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const params = new URLSearchParams({ type: kind, name, artist });
  const p = fetch(`/api/spotify?${params.toString()}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((j: Partial<SpotifyHit> | null) =>
      j ? { url: j.url ?? null, image: j.image ?? null } : null,
    )
    .catch(() => null);

  cache.set(key, p);
  return p;
}
