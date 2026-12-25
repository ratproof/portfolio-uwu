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

const saved = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const save = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // storage is turned off, so it just won't be remembered
  }
};

function savedVolume(): number {
  const v = Number(saved("volume") ?? 50);
  return v >= 0 && v <= 100 ? v : 50;
}

/** Plays `song` for every visitor, by itself, unless they pressed stop before. It's around every page, so the music never stops. */
export function ListenProvider({ song, children }: { song: SpotifyData | null; children: ReactNode }) {
  const [on, setOn] = useState(() => CAN_LISTEN && saved("listen") !== "off");
  const [state, setState] = useState<ListenState>("loading");
  const [volume, setVolume] = useState(savedVolume);
  const box = useRef<HTMLDivElement>(null);
  const listener = useRef<Listener | null>(null);
  const asked = useRef(false); // they pressed the button themselves

  const set = (next: boolean) => {
    asked.current = next;
    save("listen", next ? "on" : "off");
    setOn(next);
  };

  useEffect(() => {
    if (!on || !box.current) return;
    const l = listenAlong(box.current, savedVolume(), (s) => {
      // don't put a video in front of someone who never asked for it
      if (s === "refused" && !asked.current) setOn(false);
      else setState(s);
    });
    listener.current = l;
    return () => {
      l.stop();
      listener.current = null;
    };
  }, [on]);

  useEffect(() => listener.current?.follow(song), [song, on]);

  useEffect(() => {
    listener.current?.volume(volume);
    save("volume", String(volume));
  }, [volume]);

  // Browsers only allow sound once the visitor did something, so start at the first click or key press
  useEffect(() => {
    if (!on || state !== "blocked") return;
    const start = () => {
      if (navigator.userActivation?.hasBeenActive !== false) listener.current?.again();
    };
    window.addEventListener("click", start, true);
    window.addEventListener("keydown", start, true);
    return () => {
      window.removeEventListener("click", start, true);
      window.removeEventListener("keydown", start, true);
    };
  }, [on, state]);

  // The player sits behind the silk. It only comes forward when the browser wants a tap on it first.
  const hidden = state === "refused" ? {} : { inert: "" };

  return (
    <ListenContext.Provider value={{ can: CAN_LISTEN && song !== null, on, set, state, volume, setVolume }}>
      {on && <div className="player" data-state={state} ref={box} {...hidden} />}
      {children}
    </ListenContext.Provider>
  );
}

/** `small` is only the icon. */
export function ListenButton({ small }: { small?: boolean }) {
  const listen = useContext(ListenContext);
  if (!listen || (!listen.on && !listen.can)) return null;
  const { set } = listen;
  const on = listen.on && listen.state !== "blocked"; // no sound yet, so there's nothing to stop
  return (
    <button className={small ? "listen small" : "listen"} type="button" aria-label={on ? "stop" : "listen along"} onClick={() => set(!on)}>
      {on ? <StopIcon /> : <PlayIcon />}
      {!small && (on ? "stop" : "listen along")}
    </button>
  );
}

const NOTE: Partial<Record<ListenState, string>> = {
  paused: "paused",
  blocked: "click anywhere for sound",
  refused: "tap the video to start",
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
