import { DiscordCard } from "../components/DiscordCard";
import { config } from "../config";
import type { ConnectionState } from "../hooks/useLanyard";
import type { Badge } from "../lib/badges";
import type { LanyardData } from "../lib/lanyard";

export function Hero({
  data,
  state,
  badges,
}: {
  data: LanyardData | null;
  state: ConnectionState;
  badges: Badge[];
}) {
  return (
    <section className="hero wrap" id="home">
      <h1>{config.heading}</h1>
      <DiscordCard data={data} state={state} badges={badges} />
    </section>
  );
}
