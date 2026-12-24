import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { SpotifyData } from "../lib/lanyard";
import { CAN_LISTEN, listenAlong, type Listener, type ListenState } from "../lib/listen";
import { PlayIcon, StopIcon, VolumeIcon } from "./icons";

type Listen = {
  can: boolean; // there's a song to listen to
  on: boolean; // the visitor is listening along
  set: (on: boolean) => void;
  state: ListenState;
  volume: number;
  setVolume: (v: number) => void;
};

const ListenContext = createContext<Listen | null>(null);

function savedVolume(): number {
  try {
    const v = Number(localStorage.getItem("volume") ?? 50);
    return v >= 0 && v <= 100 ? v : 50;
  } catch {
    return 50; // storage is turned off
  }
}

/** Plays `song` for a visitor who's listening along. It's around every page, so the music never stops. */
export function ListenProvider({ song, children }: { song: SpotifyData | null; children: ReactNode }) {
  const [on, set] = useState(false);
  const [state, setState] = useState<ListenState>("loading");
  const [volume, setVolume] = useState(savedVolume);
  const box = useRef<HTMLDivElement>(null);
  const listener = useRef<Listener | null>(null);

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

  // The player sits behind the silk. It only comes forward when the browser wants a click on it first.
  const hidden = state === "blocked" ? {} : { inert: "" };

  return (
    <ListenContext.Provider value={{ can: CAN_LISTEN && song !== null, on, set, state, volume, setVolume }}>
      {on && <div className="player" data-state={state} ref={box} {...hidden} />}
      {children}
    </ListenContext.Provider>
  );
}

export function ListenButton() {
  const listen = useContext(ListenContext);
  if (!listen || (!listen.on && !listen.can)) return null;
  const { on, set } = listen;
  return (
    <button className="listen" type="button" aria-pressed={on} onClick={() => set(!on)}>
      {on ? <StopIcon /> : <PlayIcon />}
      {on ? "stop" : "listen along"}
    </button>
  );
}

const NOTE: Partial<Record<ListenState, string>> = {
  paused: "paused",
  blocked: "tap the video to start",
  missing: "couldn't find this one on YouTube",
  waiting: "waiting for the next song",
};

/** Says why there's no sound, if there isn't any. */
export function ListenNote() {
  const listen = useContext(ListenContext);
  const note = listen?.on && NOTE[listen.state];
  return note ? <span className="listen-note" role="status">{note}</span> : null;
}

export function VolumeSlider() {
  const listen = useContext(ListenContext);
  if (!listen?.on) return null;
  const { volume, setVolume } = listen;
  return (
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
  );
}
