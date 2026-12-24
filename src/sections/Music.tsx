import { useState, type CSSProperties } from "react";
import { Thumb } from "../components/Thumb";
import { useLastfm, type Item } from "../hooks/useLastfm";
import { lastfm } from "../lastfmConfig";

const nf = new Intl.NumberFormat("en");
const SHOWN = 8;

const PERIOD: Record<string, string> = {
  "7day": "what's been on repeat for the past week",
  "1month": "what's been on repeat for the past month",
  "3month": "what's been on repeat for the past 3 months",
  "6month": "what's been on repeat for the past 6 months",
  "12month": "what's been on repeat for the past year",
  overall: "what's been on repeat since the start",
};

function Albums({ items }: { items: Item[] | undefined }) {
  if (!items) {
    return (
      <div className="albums" aria-hidden="true">
        {Array.from({ length: lastfm.albumCount }, (_, i) => (
          <span className="album is-loading" key={i} />
        ))}
      </div>
    );
  }
  return (
    <ol className="albums">
      {items.map((a, i) => (
        <li key={`${a.name}|${a.artist}|${i}`}>
          <a className="album" href={a.url} target="_blank" rel="noreferrer">
            {a.image ? <img src={a.image} alt="" loading="lazy" /> : <span className="no-art" />}
            <span className="album-text">
              <b>{a.name}</b>
              <span>{a.artist}</span>
              {a.plays !== null && <span>{nf.format(a.plays)} plays</span>}
            </span>
          </a>
        </li>
      ))}
    </ol>
  );
}

function Tracks({ title, items }: { title: string; items: Item[] | undefined }) {
  const [all, setAll] = useState(false);
  const most = Math.max(1, ...(items ?? []).map((t) => t.plays ?? 0));

  return (
    <div className="tracks">
      <h3>{title}</h3>
      {items?.length === 0 && <p className="empty">Nothing here yet.</p>}
      <ol>
        {items
          ? items.slice(0, all ? undefined : SHOWN).map((t, i) => (
              <li key={`${t.name}|${t.artist}|${i}`}>
                <a
                  href={t.url}
                  target="_blank"
                  rel="noreferrer"
                  // the row fills up in proportion to the most played track
                  style={{ "--fill": (t.plays ?? 0) / most } as CSSProperties}
                >
                  <Thumb artist={t.artist} track={t.name} image={t.image} />
                  <span className="track-text">
                    <b>{t.name}</b>
                    <span>{t.artist}</span>
                  </span>
                  {t.plays !== null && <span className="plays">{nf.format(t.plays)}</span>}
                </a>
              </li>
            ))
          : Array.from({ length: SHOWN }, (_, i) => <li className="is-loading" key={i} />)}
      </ol>
      {items && items.length > SHOWN && (
        <button className="text-link" type="button" onClick={() => setAll((v) => !v)}>
          {all ? "show fewer" : `show all ${items.length}`}
        </button>
      )}
    </div>
  );
}

export function Music() {
  const { data, error } = useLastfm();
  const stats = data?.stats;

  return (
    <section className="section music" id="music">
      <div className="wrap">
        <header className="section-head">
          <h2>music</h2>
          <p>{PERIOD[lastfm.period] ?? PERIOD["1month"]}</p>
        </header>

        {error ? (
          <p className="empty">Couldn't load Last.fm: {error}</p>
        ) : (
          <>
            <Albums items={data?.albums} />
            <div className="track-lists">
              <Tracks title="most played" items={data?.tracks} />
              <Tracks title="favourites" items={data?.loved} />
            </div>
            <div className="artists">
              <h3>top artists</h3>
              <ol>
                {stats
                  ? stats.topArtists.map((a) => (
                      <li key={a.name}>
                        <a href={a.url} target="_blank" rel="noreferrer">
                          <Thumb artist={a.name} image={a.image} round />
                          <b>{a.name}</b>
                          <span className="plays">{nf.format(a.plays)} plays</span>
                        </a>
                      </li>
                    ))
                  : Array.from({ length: 5 }, (_, i) => <li className="is-loading" key={i} />)}
              </ol>
            </div>
            {stats && (
              <p className="scrobbles">
                <b>{nf.format(stats.scrobbles)}</b> scrobbles
                {stats.since && <> since {new Date(stats.since * 1000).getFullYear()}</>}, across{" "}
                {nf.format(stats.artists)} artists, {nf.format(stats.albums)} albums and{" "}
                {nf.format(stats.tracks)} tracks.
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
