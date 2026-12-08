import { useState } from "react";
import { Thumb } from "../components/Thumb";
import { useLastfm, type Item } from "../hooks/useLastfm";
import "../components/pages.css";
import "../components/music.css";

type Tab = "albums" | "tracks" | "favourites" | "stats";
const TABS: { id: Tab; label: string }[] = [
  { id: "albums", label: "albums" },
  { id: "tracks", label: "tracks" },
  { id: "favourites", label: "favourites" },
  { id: "stats", label: "stats" },
];

const nf = new Intl.NumberFormat("en");

function TrackList({ items, showPlays }: { items: Item[]; showPlays: boolean }) {
  if (items.length === 0) return <p className="empty">Nothing here yet.</p>;
  return (
    <ol className="rows">
      {items.map((t, i) => (
        <li key={`${t.name}|${t.artist}|${i}`}>
          <a href={t.url} target="_blank" rel="noreferrer">
            <span className="rank">{i + 1}</span>
            <Thumb artist={t.artist} track={t.name} image={t.image} />
            <span className="txt">
              <b>{t.name}</b>
              <i>{t.artist}</i>
            </span>
            {showPlays && t.plays !== null && <span className="plays">{nf.format(t.plays)} plays</span>}
          </a>
        </li>
      ))}
    </ol>
  );
}

export function Music() {
  const { data, error } = useLastfm();
  const [tab, setTab] = useState<Tab>("albums");

  return (
    <main className="page" id="music">
      <h2 className="page-title">music</h2>
      <p className="page-sub">what's been on repeat for the past month</p>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <p className="empty">{error}</p>}

      {!error && tab === "albums" && (
        <div className="covers">
          {data
            ? data.albums.map((a, i) => (
                <a
                  className="cover"
                  key={`${a.name}|${a.artist}|${i}`}
                  href={a.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span className="art">
                    {a.image ? (
                      <img src={a.image} alt="" loading="lazy" />
                    ) : (
                      <span className="noart">{a.name}</span>
                    )}
                  </span>
                  <span className="cap">
                    <b>{a.name}</b>
                    <i>{a.artist}</i>
                  </span>
                </a>
              ))
            : Array.from({ length: 12 }, (_, i) => (
                <div className="cover skel" key={i}>
                  <span className="art" />
                </div>
              ))}
        </div>
      )}

      {!error && tab === "tracks" && data && <TrackList items={data.tracks} showPlays />}
      {!error && tab === "favourites" && data && <TrackList items={data.loved} showPlays={false} />}

      {!error && tab === "stats" && data && (
        <>
          <div className="stat-grid">
            <div className="stat">
              <b>{nf.format(data.stats.scrobbles)}</b>
              <i>scrobbles</i>
            </div>
            <div className="stat">
              <b>{nf.format(data.stats.artists)}</b>
              <i>artists</i>
            </div>
            <div className="stat">
              <b>{nf.format(data.stats.albums)}</b>
              <i>albums</i>
            </div>
            <div className="stat">
              <b>{nf.format(data.stats.tracks)}</b>
              <i>tracks</i>
            </div>
          </div>
          {data.stats.since && (
            <p className="since">scrobbling since {new Date(data.stats.since * 1000).getFullYear()}</p>
          )}
          <h3 className="subhead">top artists this month</h3>
          <ol className="rows">
            {data.stats.topArtists.map((a, i) => (
              <li key={a.name}>
                <a href={a.url} target="_blank" rel="noreferrer">
                  <span className="rank">{i + 1}</span>
                  <Thumb artist={a.name} image={a.image} round />
                  <span className="txt">
                    <b>{a.name}</b>
                  </span>
                  <span className="plays">{nf.format(a.plays)} plays</span>
                </a>
              </li>
            ))}
          </ol>
        </>
      )}
    </main>
  );
}
