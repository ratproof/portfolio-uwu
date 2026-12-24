import { config } from "./config";
import { useLanyard } from "./hooks/useLanyard";
import { useBadges } from "./hooks/useProfile";
import { useSections } from "./hooks/useSections";
import { flagBadges } from "./lib/badges";
import { Header } from "./components/Header";
import Silk from "./components/Silk";
import { Hero } from "./sections/Hero";
import { Music } from "./sections/Music";
import { Projects } from "./sections/Projects";
import { Social } from "./sections/Social";

export default function App() {
  const active = useSections();
  const { data, state } = useLanyard(config.discordId);
  const profileBadges = useBadges(config.discordId);
  const badges = profileBadges.length
    ? profileBadges
    : flagBadges(data?.discord_user.public_flags ?? 0);

  return (
    <>
      {/* sits behind everything (z-index -1); the body has no background so it shows through */}
      <Silk
        mouse={false}
        // 100lvh = the tallest the screen gets, so the background doesn't resize when a phone's
        // address bar slides in and out (browsers without lvh ignore it and use inset: 0)
        style={{ position: "fixed", inset: 0, height: "100lvh", zIndex: -1, pointerEvents: "none" }}
      />
      <Header active={active} />
      <main>
        <Hero data={data} state={state} badges={badges} />
        <Projects />
        <Music />
        <Social user={data?.discord_user ?? null} />
      </main>
    </>
  );
}
