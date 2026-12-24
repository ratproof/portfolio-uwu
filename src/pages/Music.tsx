import { useState, type CSSProperties, type KeyboardEvent } from "react";
import { ListenControls, useListen } from "../components/Listen";
import { Lyrics } from "../components/Lyrics";
import { PlayingLabel } from "../components/PlayingLabel";
import { Thumb } from "../components/Thumb";
import { useLastfm, useNowPlaying, type Item, type Stats, type TopArtist } from "../hooks/useLastfm";
import { useTint, type Tint } from "../hooks/useCoverColor";
import { useMark } from "../hooks/useMark";
import { lastfm } from "../lastfmConfig";
import type { SpotifyData } from "../lib/lanyard";

const nf = new Intl.NumberFormat("en");

const PERIOD: Record<string, string> = {
  "7day": "what's been on repeat for the past week",
  "1month": "what's been on repeat for the past month",
  "3month": "what's been on repeat for the past 3 months",
  "6month": "what's been on repeat for the past 6 months",
  "12month": "what's been on repeat for the past year",
  overall: "what's been on repeat since the start",
};

const TABS = ["tracks", "favourites", "albums", "artists"] as const;
type Tab = (typeof TABS)[number];

function NowPlaying({
  stats,
  spotify,
  onTint,
}: {
  stats: Stats | undefined;
  spotify: SpotifyData | null;
  onTint: Tint;
}) {
  const track = useNowPlaying(spotify);
  useTint(track?.image ?? null, onTint);
  const listen = useListen(spotify);

  const since = stats?.since ? ` since ${new Date(stats.since * 1000).getFullYear()}` : "";

  return (
    <section className="glass now" aria-label="Now playing">
      {track?.image && <img key={track.image} className="glow" src={track.image} alt="" />}
      <div className="now-track">
        {/* while you listen along, the cover opens up into the video */}
        <span className="now-cover" data-video={listen.video || undefined}>
          {track?.image && <img key={track.image} src={track.image} alt="" />}
          {listen.on && <span className="now-video" data-state={listen.state} ref={listen.box} />}
        </span>
        {track && (
          <div className="now-text" key={`${track.name}|${track.artist}`}>
            <PlayingLabel track={track} />
            <h2>
              <a href={track.url} target="_blank" rel="noreferrer">{track.name}</a>
            </h2>
            <p>{track.artist}</p>
            {(track.playing || listen.on) && <ListenControls listen={listen} />}
          </div>
        )}
      </div>
      {stats && (
        <dl className="stats">
          <div><dt>scrobbles{since}</dt><dd>{nf.format(track?.scrobbles ?? stats.scrobbles)}</dd></div>
          <div><dt>artists</dt><dd>{nf.format(stats.artists)}</dd></div>
          <div><dt>albums</dt><dd>{nf.format(stats.albums)}</dd></div>
          <div><dt>tracks</dt><dd>{nf.format(stats.tracks)}</dd></div>
        </dl>
      )}
      {track && <Lyrics track={track} />}
    </section>
  );
}

function Tracks({ items, ranked }: { items: Item[]; ranked: boolean }) {
  if (items.length === 0) return <p className="empty">Nothing here yet.</p>;
  return (
    <ol className="tracks" style={{ "--rows": Math.ceil(items.length / 2) } as CSSProperties}>
      {items.map((t, i) => (
        <li key={`${t.name}|${t.artist}|${i}`}>
          <a href={t.url} target="_blank" rel="noreferrer">
            {ranked && <span className="rank">{i + 1}</span>}
            <Thumb artist={t.artist} track={t.name} image={t.image} />
            <span className="track-text">
              <b>{t.name}</b>
              <span>{t.artist}</span>
            </span>
            {ranked && t.plays !== null && <span className="plays">{nf.format(t.plays)} plays</span>}
          </a>
        </li>
      ))}
    </ol>
  );
}

function Cover({ album }: { album: Item }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className="cover">
      {album.image && !broken ? (
        <img src={album.image} alt="" loading="lazy" onError={() => setBroken(true)} />
      ) : (
        album.name.charAt(0)
      )}
    </span>
  );
}

function Albums({ items }: { items: Item[] }) {
  if (items.length === 0) return <p className="empty">Nothing here yet.</p>;
  return (
    <ol className="albums">
      {items.map((a, i) => (
        <li key={`${a.name}|${a.artist}|${i}`}>
          <a href={a.url} target="_blank" rel="noreferrer">
            {/* the key gives a better cover that arrives later a fresh start */}
            <Cover key={a.image} album={a} />
            <b>{a.name}</b>
            <span>{a.artist}</span>
          </a>
        </li>
      ))}
    </ol>
  );
}

function Artists({ items }: { items: TopArtist[] }) {
  if (items.length === 0) return <p className="empty">Nothing here yet.</p>;
  return (
    <ol className="artists">
      {items.map((a) => (
        <li key={a.name}>
          <a href={a.url} target="_blank" rel="noreferrer">
            <Thumb artist={a.name} image={a.image} round />
            <b>{a.name}</b>
            <span>{nf.format(a.plays)} plays</span>
          </a>
        </li>
      ))}
    </ol>
  );
}

export function Music({ spotify, onTint }: { spotify: SpotifyData | null; onTint: Tint }) {
  const { data, error } = useLastfm();
  const [tab, setTab] = useState<Tab>("tracks");
  const { ref, style } = useMark<HTMLDivElement>(tab);

  // Left and right arrows move between the tabs.
  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = TABS[(TABS.indexOf(tab) + step + TABS.length) % TABS.length];
    setTab(next);
    ref.current?.querySelector<HTMLElement>(`[data-mark="${next}"]`)?.focus();
  };

  return (
    <main className="page wrap">
      <header className="page-head">
        <h1>music</h1>
        <p>{PERIOD[lastfm.period] ?? PERIOD["1month"]}</p>
      </header>

      {error ? (
        <p className="empty">Couldn't load Last.fm: {error}</p>
      ) : (
        <>
          <NowPlaying stats={data?.stats} spotify={spotify} onTint={onTint} />

          <div className="tabs" role="tablist" aria-label="Music" ref={ref} onKeyDown={onKeyDown}>
            <span className="mark" style={style} aria-hidden="true" />
            {TABS.map((t) => (
              <button
                key={t}
                id={`tab-${t}`}
                data-mark={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                aria-controls="music-panel"
                tabIndex={tab === t ? 0 : -1}
                onClick={() => setTab(t)}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="panel" id="music-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} key={tab}>
            {!data && <p className="empty">Loading…</p>}
            {data && tab === "tracks" && <Tracks items={data.tracks} ranked />}
            {data && tab === "favourites" && <Tracks items={data.loved} ranked={false} />}
            {data && tab === "albums" && <Albums items={data.albums} />}
            {data && tab === "artists" && <Artists items={data.stats.topArtists} />}
          </div>
        </>
      )}
    </main>
  );
}
