import type { RecentTrack } from "../hooks/useLastfm";

function ago(unixSeconds: number): string {
  const minutes = Math.round((Date.now() / 1000 - unixSeconds) / 60);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.round(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}

export function PlayingLabel({ track }: { track: RecentTrack }) {
  if (!track.playing) return <p className="now-label">last played{track.at ? ` ${ago(track.at)}` : ""}</p>;
  return (
    <p className="now-label">
      <span className="beat" aria-hidden="true"><i /><i /><i /></span>
      playing now
    </p>
  );
}
