// Time-synced lyrics from LRCLIB, a free community database (no key needed).

export type Line = { at: number; text: string }; // at = seconds into the song

type Hit = { duration?: number; syncedLyrics?: string | null };

const cache = new Map<string, Promise<Line[] | null>>();

/** `length` (seconds) picks the right version of a song, so the timing matches what's playing. */
export function fetchLyrics(name: string, artist: string, length: number | null): Promise<Line[] | null> {
  const key = `${name}|${artist}|${length === null ? "" : Math.round(length)}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const p = find(name, artist, length);
  cache.set(key, p);
  // a failed request may work next time; "no lyrics" won't change
  p.catch(() => cache.delete(key));
  return p;
}

async function find(name: string, artist: string, length: number | null): Promise<Line[] | null> {
  const exact = await search(name, artist, length);
  if (exact) return exact;
  // Try again without extras like "(feat. X)", "[Remix]", "- Remastered 1999" and guest artists.
  const plain = name.replace(/\s*[([].*?[)\]]/g, "").replace(/\s+-\s+.*$/, "").trim();
  const main = artist.split(/, | & | feat\.? /i)[0];
  if (!plain || (plain === name && main === artist)) return null;
  return search(plain, main, length);
}

async function search(name: string, artist: string, length: number | null): Promise<Line[] | null> {
  const params = new URLSearchParams({ track_name: name, artist_name: artist });
  const res = await fetch(`https://lrclib.net/api/search?${params.toString()}`);
  if (!res.ok) throw new Error(`LRCLIB error ${res.status}`);
  const hits = ((await res.json()) as Hit[]).filter((h) => h.syncedLyrics);
  const off = (h: Hit) => (length === null ? 0 : Math.abs((h.duration ?? 0) - length));
  const best = hits.sort((a, b) => off(a) - off(b))[0];
  // More than a few seconds apart means it's another version, and the lines would be out of time.
  if (!best?.syncedLyrics || off(best) > 4) return null;
  const lines = parse(best.syncedLyrics);
  return lines.length ? lines : null;
}

/** Reads the LRC format: "[01:23.45] words", sometimes with several times on one line. */
function parse(lrc: string): Line[] {
  const lines: Line[] = [];
  for (const row of lrc.split("\n")) {
    const text = row.replace(/\[[^\]]*\]/g, "").trim();
    for (const [, min, sec] of row.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)) {
      lines.push({ at: Number(min) * 60 + Number(sec), text });
    }
  }
  return lines.sort((a, b) => a.at - b.at);
}
