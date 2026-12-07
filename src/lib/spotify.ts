// Looks up real Spotify links through our /api/spotify function.
// Returns null if the function isn't available (e.g. plain `vite` dev) or finds nothing,
// so callers can keep a fallback link.

type Kind = "album" | "track" | "artist";

const cache = new Map<string, Promise<string | null>>();

export function spotifyLink(kind: Kind, name: string, artist = ""): Promise<string | null> {
  const key = `${kind}|${name}|${artist}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const params = new URLSearchParams({ type: kind, name, artist });
  const p = fetch(`/api/spotify?${params.toString()}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { url?: string | null } | null) => j?.url ?? null)
    .catch(() => null);

  cache.set(key, p);
  return p;
}
