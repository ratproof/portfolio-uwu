// Plays the song you're listening to for a visitor, on YouTube's own player, and keeps it at the
// same second. It uses the same clock as the lyrics, so those two always match.

import type { SpotifyData } from "./lanyard";

/** Set while building, see vite.config.ts. Without a YouTube key there's nothing to play. */
declare const __LISTEN__: boolean;
export const CAN_LISTEN = __LISTEN__;

export type ListenState =
  | "loading"
  | "playing"
  | "paused" // by the visitor
  | "blocked" // no sound allowed until the visitor clicks, taps or types something
  | "refused" // not even then, only after a tap on the video itself (mostly iPhones)
  | "missing" // not on YouTube
  | "waiting"; // you stopped playing

type Player = {
  loadVideoById(o: { videoId: string; startSeconds: number }): void;
  cueVideoById(o: { videoId: string; startSeconds: number }): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getPlayerState(): number;
  setVolume(v: number): void;
  destroy(): void;
};
type YouTube = { Player: new (el: HTMLElement, options: object) => Player };

const ENDED = 0, PLAYING = 1, PAUSED = 2;

let api: Promise<YouTube> | null = null;

/** YouTube's script. Only loaded once someone wants to listen. */
function youtube(): Promise<YouTube> {
  api ??= new Promise<YouTube>((resolve, reject) => {
    const w = window as unknown as { YT?: YouTube; onYouTubeIframeAPIReady?: () => void };
    w.onYouTubeIframeAPIReady = () => resolve(w.YT!);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      api = null; // so the next try loads it again
      reject(new Error("YouTube didn't load"));
    };
    document.head.append(script);
  });
  return api;
}

const lookups = new Map<string, Promise<string[]>>();

function videos(track: string): Promise<string[]> {
  const known = lookups.get(track);
  if (known) return known;
  const ask = async () => {
    const res = await fetch(`/api/youtube?track=${encodeURIComponent(track)}`);
    if (!res.ok) throw new Error(`lookup error ${res.status}`);
    return ((await res.json()) as { ids: string[] }).ids;
  };
  // right after a song change the server can still see the last one, so try once more
  const p = ask().catch(() => new Promise((r) => setTimeout(r, 2000)).then(ask));
  lookups.set(track, p);
  p.catch(() => lookups.delete(track));
  return p;
}

export type Listener = {
  follow(song: SpotifyData | null): void;
  /** Try once more, after the visitor did something on the page. */
  again(): void;
  volume(v: number): void;
  stop(): void;
};

export function listenAlong(box: HTMLElement, volume: number, onState: (s: ListenState) => void): Listener {
  let song: SpotifyData | null = null;
  let ids: string[] = [];
  let at = 0; // which of the ids is loaded
  let player: Player | null = null;
  let ready = false;
  let stopped = false;
  let changing = false; // between two songs
  let held = false; // the visitor paused it, so don't start the next song by itself
  let touched = false; // the visitor did something on the page
  let allowed = false; // whether that was so when the video was loaded
  let seeks = 0;
  let jumped = 0; // when the last jump was
  // How long the player takes to get going, in seconds. Loading a video takes longer than a jump inside it.
  const wake = { load: 0, jump: 0 };
  let measure: keyof typeof wake | null = null; // the next check shows how much this one was off

  const position = () => (song ? Math.max(0, (Date.now() - song.timestamps.start) / 1000) : 0);

  /** Where to start so it's on time once it plays. */
  const target = (kind: keyof typeof wake) => {
    jumped = Date.now();
    measure = kind;
    return position() + wake[kind];
  };

  const sync = () => {
    if (!song || !ready || changing || player?.getPlayerState() !== PLAYING) return;
    if (Date.now() - jumped < 1500) return; // let it settle first
    const behind = position() - player.getCurrentTime();
    if (measure && Math.abs(behind) < 5) wake[measure] = Math.min(3, Math.max(0, wake[measure] + behind));
    measure = null;
    // every jump is a tiny gap in the music, so be less strict when a slow connection keeps needing them
    if (Math.abs(behind) < Math.min(2, 0.15 * 1.4 ** seeks)) return;
    seeks += 1;
    player.seekTo(target("jump"), true);
  };

  const active = () => touched || (navigator.userActivation?.hasBeenActive ?? false);

  const load = () => {
    if (!song || !ready) return; // onReady loads the newest song
    allowed = active();
    const videoId = ids[at];
    if (!videoId) {
      onState("missing");
      return;
    }
    const video = { videoId, startSeconds: target("load") };
    if (held) {
      player?.cueVideoById(video);
      onState("paused");
    } else player?.loadVideoById(video);
  };

  const start = async () => {
    const YT = await youtube();
    if (stopped || player) return;
    const el = document.createElement("div"); // YouTube swaps this for its iframe
    box.replaceChildren(el);
    player = new YT.Player(el, {
      host: "https://www.youtube-nocookie.com",
      width: "100%",
      height: "100%",
      playerVars: { autoplay: 1, controls: 0, disablekb: 1, playsinline: 1, rel: 0, iv_load_policy: 3, origin: location.origin },
      events: {
        onReady: () => {
          if (stopped) return;
          ready = true;
          player?.setVolume(volume);
          if (ids.length) load();
        },
        onStateChange: ({ data }: { data: number }) => {
          if (stopped) return;
          if (data === PLAYING) {
            if (!song) return player?.pauseVideo();
            changing = false;
            if (held) {
              // back from a pause, so catch up right away
              held = false;
              player?.seekTo(target("jump"), true);
            }
            onState("playing");
          } else if (data === PAUSED && song && !changing) {
            held = true;
            measure = null;
            onState("paused");
          } else if (data === ENDED) {
            held = false; // some browsers say "paused" just before the end
            onState("waiting");
          }
        },
        onAutoplayBlocked: () => {
          if (stopped) return;
          if (allowed) onState("refused");
          else if (active()) load(); // they clicked while it was loading
          else onState("blocked");
        },
        // not allowed outside YouTube, or taken down
        onError: () => {
          at += 1;
          load();
        },
      },
    });
  };

  const timer = window.setInterval(sync, 1000);

  return {
    follow(next) {
      const before = song;
      song = next;
      if (!next) {
        if (ready) player?.pauseVideo();
        onState("waiting");
        return;
      }
      if (before?.track_id === next.track_id) {
        // you skipped to another part of the same song
        if (before.timestamps.start !== next.timestamps.start) {
          seeks = 0;
          sync();
        }
        return;
      }
      ids = [];
      at = 0;
      seeks = 0;
      changing = true;
      if (ready) player?.pauseVideo();
      onState("loading");
      Promise.all([videos(next.track_id), start()])
        .then(([found]) => {
          if (stopped || song?.track_id !== next.track_id) return;
          ids = found;
          load();
        })
        .catch(() => !stopped && song?.track_id === next.track_id && onState("missing"));
    },
    again() {
      touched = true;
      held = false;
      if (ids.length) load();
    },
    volume(v) {
      volume = v;
      if (ready) player?.setVolume(v);
    },
    stop() {
      stopped = true;
      window.clearInterval(timer);
      player?.destroy();
      box.replaceChildren();
    },
  };
}
