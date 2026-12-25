import { useNow } from "../hooks/useLanyard";
import type { RecentTrack } from "../hooks/useLastfm";
import { formatClock } from "../lib/lanyard";

/** How far into the song you are. Shows nothing when we don't know. */
export function Progress({ track }: { track: RecentTrack }) {
  if (!track.playing || track.start === null || track.length === null) return null;
  return <Bar start={track.start} length={track.length} />;
}

function Bar({ start, length }: { start: number; length: number }) {
  const at = Math.min(Math.max(0, useNow() - start), length * 1000);
  return (
    <div className="track-time">
      <span>{formatClock(at)}</span>
      <span className="bar">
        <span key={start} style={{ transform: `scaleX(${at / (length * 1000)})` }} />
      </span>
      <span>{formatClock(length * 1000)}</span>
    </div>
  );
}
