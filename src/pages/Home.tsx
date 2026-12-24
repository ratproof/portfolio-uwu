import type { CSSProperties } from "react";
import { DiscordCard } from "../components/DiscordCard";
import { config } from "../config";
import { useTint, type Tint } from "../hooks/useCoverColor";
import type { ConnectionState } from "../hooks/useLanyard";
import { useNowPlaying } from "../hooks/useLastfm";
import type { Badge } from "../lib/badges";
import type { LanyardData } from "../lib/lanyard";

export function Home({
  data,
  state,
  badges,
  onTint,
}: {
  data: LanyardData | null;
  state: ConnectionState;
  badges: Badge[];
  onTint: Tint;
}) {
  const track = useNowPlaying(data?.spotify ?? null);
  useTint(track?.image ?? null, onTint);

  return (
    <main className="hero wrap">
      {/* the words come in one after another */}
      <h1 aria-label={config.heading}>
        {config.heading.split(" ").map((word, i) => (
          <span key={i} aria-hidden="true" style={{ "--i": i } as CSSProperties}>
            {word}
          </span>
        ))}
      </h1>
      <DiscordCard data={data} state={state} badges={badges} track={track} />
    </main>
  );
}
