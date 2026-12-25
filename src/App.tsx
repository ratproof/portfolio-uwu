import { useEffect } from "react";
import { config } from "./config";
import { useCoverColors } from "./hooks/useCoverColor";
import { useLanyard } from "./hooks/useLanyard";
import { useNowPlaying } from "./hooks/useLastfm";
import { useBadges } from "./hooks/useProfile";
import { useRoute } from "./hooks/useRoute";
import { flagBadges } from "./lib/badges";
import { ListenProvider } from "./components/Listen";
import { Sidebar } from "./components/Sidebar";
import Silk from "./components/Silk";
import { Home } from "./pages/Home";
import { Music } from "./pages/Music";
import { Projects } from "./pages/Projects";
import { Social } from "./pages/Social";

export default function App() {
  const route = useRoute();
  const { data, state } = useLanyard(config.discordId);
  // Spotify through Discord says exactly how far into the song you are, so only that can be played along
  const song = data?.spotify ?? null;
  const track = useNowPlaying(song);
  // the silk takes the two main colours of the cover that's playing
  const tint = useCoverColors(track?.image ?? null);
  // lighter grey text while the background is coloured, see styles.css
  useEffect(() => void document.documentElement.toggleAttribute("data-tinted", tint !== null), [tint]);
  const profileBadges = useBadges(config.discordId);
  const badges = profileBadges.length
    ? profileBadges
    : flagBadges(data?.discord_user.public_flags ?? 0);

  return (
    <ListenProvider song={song}>
      {/* sits behind everything (z-index -1); the body has no background so it shows through */}
      <Silk
        mouse={false}
        color={tint?.[0]}
        color2={tint?.[1]}
        fill={tint ? 1 : 0}
        // 100lvh = the tallest the screen gets, so the background doesn't resize when a phone's
        // address bar slides in and out (browsers without lvh ignore it and use inset: 0)
        style={{ position: "fixed", inset: 0, height: "100lvh", zIndex: -1, pointerEvents: "none" }}
      />
      <div className="app">
        <Sidebar route={route} data={data} state={state} badges={badges} track={track} />
        <div className="content">
          {route === "projects" ? (
            <Projects />
          ) : route === "music" ? (
            <Music />
          ) : route === "social" ? (
            <Social data={data} />
          ) : (
            <Home track={track} />
          )}
        </div>
      </div>
    </ListenProvider>
  );
}
