import { ListenButton, ListenNote, VolumeSlider } from "../components/Listen";
import { Lyrics } from "../components/Lyrics";
import { PlayingLabel } from "../components/PlayingLabel";
import { Progress } from "../components/Progress";
import { config } from "../config";
import type { RecentTrack } from "../hooks/useLastfm";
import { useTilt } from "../hooks/useTilt";

/** The song that's on, as big as it gets, with its lyrics in time. */
export function Home({ track }: { track: RecentTrack | null }) {
  const cover = useTilt<HTMLAnchorElement>();

  if (!track) {
    return (
      <main className="home">
        <h1 className="hello">{config.heading}</h1>
      </main>
    );
  }

  return (
    <main className="home">
      <section className="big-song" aria-label="Music">
        <a className="big-cover" href={track.url} target="_blank" rel="noreferrer" tabIndex={-1} aria-hidden="true" ref={cover}>
          {track.image && <img key={track.image} src={track.image} alt="" />}
        </a>
        <div className="big-text">
          <div className="big-names" key={`${track.name}|${track.artist}`}>
            <PlayingLabel track={track} />
            <h1>
              <a href={track.url} target="_blank" rel="noreferrer">{track.name}</a>
            </h1>
            <p>{track.artist}</p>
          </div>
          {track.playing && (
            <div className="listen-row">
              <ListenButton />
              <VolumeSlider />
              <ListenNote />
            </div>
          )}
        </div>
      </section>
      <Progress track={track} />
      <Lyrics track={track} />
    </main>
  );
}
