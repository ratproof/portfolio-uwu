import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { RecentTrack } from "../hooks/useLastfm";
import { fetchLyrics, type Line } from "../lib/lyrics";

const NONE: Line[] = [];

/** Null when there's nothing to show. An empty list while the next song's lyrics load. */
function useLyrics({ name, artist, length }: RecentTrack, wanted: boolean): Line[] | null {
  const id = wanted ? `${name}|${artist}` : "";
  const [found, setFound] = useState<{ id: string; lines: Line[] | null }>({ id: "", lines: null });

  useEffect(() => {
    if (!id) {
      setFound({ id, lines: null });
      return;
    }
    let cancelled = false;
    fetchLyrics(name, artist, length)
      .catch(() => null)
      .then((lines) => !cancelled && setFound({ id, lines }));
    return () => {
      cancelled = true;
    };
  }, [id, name, artist, length]);

  if (!id) return null;
  // Between two songs with lyrics, keep the space so the page doesn't jump.
  return found.id === id ? found.lines : found.lines && NONE;
}

/** The line being sung, or -1 before the first one. `start` is when the song began, in ms. */
function useCurrentLine(lines: Line[], start: number): number {
  const [index, setIndex] = useState(-1);

  useEffect(() => {
    let timer: number | undefined;
    const tick = () => {
      window.clearTimeout(timer);
      const time = (Date.now() - start) / 1000;
      const next = lines.findIndex((l) => l.at > time);
      setIndex(next === -1 ? lines.length - 1 : next - 1);
      if (next !== -1) timer = window.setTimeout(tick, Math.max(30, (lines[next].at - time) * 1000));
    };
    tick();
    // timers run late in background tabs, so catch up when you're back
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [lines, start]);

  return index;
}

function Lines({ lines, start }: { lines: Line[]; start: number }) {
  const index = useCurrentLine(lines, start);
  const list = useRef<HTMLOListElement>(null);
  const [y, setY] = useState(0);

  // Slide the current line to the middle. Long lines wrap, so measure instead of counting.
  useLayoutEffect(() => {
    const ol = list.current;
    const box = ol?.parentElement;
    if (!ol || !box) return;
    const place = () => {
      const li = ol.children[Math.max(0, index)] as HTMLElement | undefined;
      if (li) setY(box.clientHeight / 2 - li.offsetTop - li.offsetHeight / 2);
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(ol);
    observer.observe(box); // it grows as it opens
    return () => observer.disconnect();
  }, [index, lines]);

  return (
    <ol ref={list} style={{ transform: `translateY(${y}px)` }}>
      {lines.map((l, i) => (
        <li key={i} data-now={i === index || undefined}>
          {l.text || "♪"}
        </li>
      ))}
    </ol>
  );
}

/** Lyrics that follow the song. Only shown when we know how far into the song it is. */
export function Lyrics({ track }: { track: RecentTrack }) {
  const lines = useLyrics(track, track.playing && track.start !== null);
  if (!lines || track.start === null) return null;
  return (
    <div className="lyrics" role="group" aria-label="Lyrics">
      {lines.length > 0 && <Lines key={`${track.name}|${track.artist}`} lines={lines} start={track.start} />}
    </div>
  );
}
