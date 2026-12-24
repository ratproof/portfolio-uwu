import { createContext, useContext, useEffect, useRef, useState } from "react";
import { navigate } from "../hooks/useRoute";
import type { SpotifyData } from "../lib/lanyard";
import { listenAlong, type Listener, type ListenState } from "../lib/listen";
import { PlayIcon, StopIcon, VolumeIcon } from "./icons";

/** `can`: there's a song to listen to. `on`: the visitor is listening along. */
export const ListenContext = createContext<{ can: boolean; on: boolean; set: (on: boolean) => void }>({
  can: false,
  on: false,
  set: () => {},
});

/** On the home page: the music plays on the music page, so go there. */
export function ListenLink() {
  const { can, set } = useContext(ListenContext);
  if (!can) return null;
  const go = () => {
    set(true);
    navigate("music");
  };
  return <button className="listen" type="button" onClick={go}><PlayIcon />listen along</button>;
}

function savedVolume(): number {
  try {
    const v = Number(localStorage.getItem("volume") ?? 50);
    return v >= 0 && v <= 100 ? v : 50;
  } catch {
    return 50; // storage is turned off
  }
}

/** Plays `song` in the element that gets `box` as its ref, while the visitor is listening along. */
export function useListen(song: SpotifyData | null) {
  const { can, on, set } = useContext(ListenContext);
  const box = useRef<HTMLSpanElement>(null);
  const listener = useRef<Listener | null>(null);
  const [state, setState] = useState<ListenState>("loading");
  const [volume, setVolume] = useState(savedVolume);

  useEffect(() => {
    if (!on || !box.current) return;
    const l = listenAlong(box.current, savedVolume(), setState);
    listener.current = l;
    return () => {
      l.stop();
      listener.current = null;
    };
  }, [on]);

  useEffect(() => listener.current?.follow(song), [song, on]);

  useEffect(() => {
    listener.current?.volume(volume);
    try {
      localStorage.setItem("volume", String(volume));
    } catch {
      // it just won't be remembered
    }
  }, [volume]);

  // nothing to see while there's no song on
  const video = on && state !== "missing" && state !== "waiting";
  return { can, on, set, box, state, video, volume, setVolume };
}

const NOTE: Partial<Record<ListenState, string>> = {
  paused: "paused, click the video to join again",
  blocked: "click the video to start",
  missing: "couldn't find this one on YouTube",
  waiting: "waiting for the next song",
};

export function ListenControls({ listen }: { listen: ReturnType<typeof useListen> }) {
  const { can, on, set, state, video, volume, setVolume } = listen;
  if (!on && !can) return null;
  return (
    <div className="listen-row">
      <button className="listen" type="button" aria-pressed={on} onClick={() => set(!on)}>
        {on ? <StopIcon /> : <PlayIcon />}
        {on ? "stop" : "listen along"}
      </button>
      {video && (
        <label className="volume">
          <VolumeIcon />
          <input
            type="range"
            min="0"
            max="100"
            value={volume}
            aria-label="Volume"
            style={{ backgroundSize: `${volume}% 100%` }}
            onChange={(e) => setVolume(Number(e.target.value))}
          />
        </label>
      )}
      {on && NOTE[state] && <span className="listen-note" role="status">{NOTE[state]}</span>}
    </div>
  );
}
