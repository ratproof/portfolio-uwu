import { discordProfileUrl } from "../config";
import { useNow, type ConnectionState } from "../hooks/useLanyard";
import type { Badge } from "../lib/badges";
import {
  ACTIVITY_VERB,
  STATUS_LABEL,
  activityImage,
  avatarUrl,
  decorationUrl,
  emojiUrl,
  formatClock,
  nameplateUrl,
  serverTag,
  type Activity,
  type LanyardData,
  type SpotifyData,
} from "../lib/lanyard";

const CUSTOM_STATUS = 4;

function devices(d: LanyardData): string {
  const list = [
    d.active_on_discord_desktop && "desktop",
    d.active_on_discord_mobile && "mobile",
    d.active_on_discord_web && "web",
  ].filter((x): x is string => Boolean(x));
  if (list.length === 0) return "";
  if (list.length === 1) return `on ${list[0]}`;
  return `on ${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
}

function Listening({ s }: { s: SpotifyData }) {
  const now = useNow();
  const length = s.timestamps.end - s.timestamps.start;
  const at = Math.min(Math.max(0, now - s.timestamps.start), length);
  return (
    <a
      className="doing"
      href={`https://open.spotify.com/track/${s.track_id}`}
      target="_blank"
      rel="noreferrer"
    >
      {s.album_art_url && <img key={s.album_art_url} className="glow" src={s.album_art_url} alt="" />}
      {s.album_art_url && <img className="doing-art" src={s.album_art_url} alt="" />}
      <span className="doing-text">
        <span className="now-label">
          <span className="beat" aria-hidden="true"><i /><i /><i /></span>
          listening to spotify
        </span>
        <b>{s.song}</b>
        <span>{s.artist.replace(/; /g, ", ")}</span>
      </span>
      <span className="track-time">
        <span>{formatClock(at)}</span>
        <span className="bar">
          <span key={s.track_id} style={{ transform: `scaleX(${length > 0 ? at / length : 0})` }} />
        </span>
        <span>{formatClock(length)}</span>
      </span>
    </a>
  );
}

function Elapsed({ since }: { since: number }) {
  return <span>{formatClock(useNow() - since)} elapsed</span>;
}

function Doing({ a }: { a: Activity }) {
  const image = activityImage(a);
  return (
    <div className="doing">
      {image && <img className="glow" src={image} alt="" />}
      {image && <img className="doing-art" src={image} alt="" />}
      <span className="doing-text">
        <span className="now-label">{(ACTIVITY_VERB[a.type] ?? "Playing").toLowerCase()}</span>
        <b>{a.name}</b>
        {a.details && <span>{a.details}</span>}
        {a.state && <span>{a.state}</span>}
        {a.timestamps?.start && <Elapsed since={a.timestamps.start} />}
      </span>
    </div>
  );
}

export function DiscordCard({
  data,
  state,
  badges,
}: {
  data: LanyardData | null;
  state: ConnectionState;
  badges: Badge[];
}) {
  if (!data) {
    return (
      <section className="card" aria-label="Discord">
        <p className="card-note">
          {state === "missing"
            ? "Lanyard can't see this account. Join discord.gg/lanyard with it and check the ID in src/config.ts. Add ?demo to the URL to preview."
            : "Connecting to Discord…"}
        </p>
      </section>
    );
  }

  const user = data.discord_user;
  const status = data.discord_status;
  const custom = data.activities.find((a) => a.type === CUSTOM_STATUS);
  const emoji = custom?.emoji;
  const emojiSrc = emoji ? emojiUrl(emoji) : null;
  const doing = data.activities.filter(
    (a) => a.type !== CUSTOM_STATUS && !(data.spotify && a.name === "Spotify"),
  );
  const plate = nameplateUrl(user);
  const frame = decorationUrl(user);
  const tag = serverTag(user);

  return (
    <section className="card" aria-label="Discord">
      <div className="card-top">
        {plate && <img className="plate" src={plate} alt="" />}
        <div className="avatar">
          <img src={avatarUrl(user)} alt="" />
          {frame && <img className="frame" src={frame} alt="" />}
        </div>
        <div className="who">
          <p className="who-name">
            <b>{user.global_name ?? user.username}</b>
            {tag && (
              <span className="tag">
                {tag.badge && <img src={tag.badge} alt="" />}
                {tag.tag}
              </span>
            )}
          </p>
          <p className="presence">
            <span className="dot" data-status={status} />
            {STATUS_LABEL[status]}
          </p>
          {status !== "offline" && <p className="devices">{devices(data)}</p>}
        </div>
      </div>

      {custom && (custom.state || emoji) && (
        <p className="custom">
          {emoji && (emojiSrc ? <img src={emojiSrc} alt={emoji.name} /> : `${emoji.name} `)}
          {custom.state}
        </p>
      )}

      {data.spotify && <Listening s={data.spotify} />}
      {doing.map((a) => (
        <Doing key={a.id} a={a} />
      ))}

      <div className="card-foot">
        <a className="button" href={discordProfileUrl} target="_blank" rel="noreferrer">
          add me on discord
        </a>
        {badges.length > 0 && (
          <ul className="badges">
            {badges.map((b) => (
              <li key={b.icon}>
                <img src={b.icon} alt={b.label} title={b.label} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
