import { discordProfileUrl } from "../config";
import { Lyrics } from "./Lyrics";
import { ListenButton, ListenNote } from "./Listen";
import { PlayingLabel } from "./PlayingLabel";
import { useNow, type ConnectionState } from "../hooks/useLanyard";
import type { RecentTrack } from "../hooks/useLastfm";
import { useTilt } from "../hooks/useTilt";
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

function Progress({ start, length }: { start: number; length: number }) {
  const at = Math.min(Math.max(0, useNow() - start), length * 1000);
  return (
    <div className="track-time">
      <span>{formatClock(at)}</span>
      <span className="bar">
        <span key={start} style={{ transform: `scaleX(${at / (length * 1000)})` }} />
      </span>
      <span>{formatClock(length * 1000)}</span>
    </div>
  );
}

function Song({ track }: { track: RecentTrack }) {
  return (
    <div className="doing song">
      {track.image && <img key={track.image} className="glow" src={track.image} alt="" />}
      {track.image && <img key={`${track.image} art`} className="doing-art" src={track.image} alt="" />}
      <div className="doing-text" key={`${track.name}|${track.artist}`}>
        <PlayingLabel track={track} />
        <a href={track.url} target="_blank" rel="noreferrer">{track.name}</a>
        <span>{track.artist}</span>
      </div>
      {track.playing && <ListenButton />}
      <ListenNote />
      {track.playing && track.start !== null && track.length !== null && (
        <Progress start={track.start} length={track.length} />
      )}
      <Lyrics track={track} />
    </div>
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
        <span>{(ACTIVITY_VERB[a.type] ?? "Playing").toLowerCase()}</span>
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
  track,
}: {
  data: LanyardData | null;
  state: ConnectionState;
  badges: Badge[];
  track: RecentTrack | null;
}) {
  const card = useTilt<HTMLElement>();

  if (!data) {
    return (
      <section className="card is-empty" aria-label="Discord">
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
  const plateVideo = nameplateUrl(user, true);
  // people who turned animations off on their device get the still versions
  const moving = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const frame = decorationUrl(user, moving);
  const tag = serverTag(user);
  const on = status === "offline" ? "" : devices(data);

  return (
    <section className="card" aria-label="Discord" ref={card}>
      {plate && plateVideo && (
        <video key={plateVideo} className="plate" src={plateVideo} poster={plate} autoPlay={moving} muted loop playsInline aria-hidden="true" />
      )}
      <div className="avatar">
        <img src={avatarUrl(user)} alt="" />
        {frame && <img className="frame" src={frame} alt="" />}
      </div>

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
        {STATUS_LABEL[status]} {on}
      </p>
      {custom && (custom.state || emoji) && (
        <p className="custom">
          {emoji && (emojiSrc ? <img src={emojiSrc} alt={emoji.name} /> : `${emoji.name} `)}
          {custom.state}
        </p>
      )}
      {badges.length > 0 && (
        <ul className="badges">
          {badges.map((b) => (
            <li key={b.icon}>
              <img src={b.icon} alt={b.label} title={b.label} />
            </li>
          ))}
        </ul>
      )}

      {track && <Song track={track} />}
      {doing.map((a) => (
        <Doing key={a.id} a={a} />
      ))}

      <a className="button" href={discordProfileUrl} target="_blank" rel="noreferrer">
        add me on discord
      </a>
    </section>
  );
}
