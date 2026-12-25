import { useState, type ComponentType, type MouseEvent, type SVGProps } from "react";
import { config, discordProfileUrl } from "../config";
import { useNow, type ConnectionState } from "../hooks/useLanyard";
import { useHistory, type RecentTrack } from "../hooks/useLastfm";
import { useMark } from "../hooks/useMark";
import { navigate, pathFor, type Route } from "../hooks/useRoute";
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
import { projects } from "../lib/projects";
import { socials } from "../lib/social";
import { FolderIcon, HomeIcon, MusicIcon, SocialIcon } from "./icons";
import { ListenButton, ListenNote } from "./Listen";
import { Lyrics } from "./Lyrics";
import { PlayingLabel } from "./PlayingLabel";
import { Progress } from "./Progress";
import { Thumb } from "./Thumb";

const nf = new Intl.NumberFormat("en");
const CUSTOM_STATUS = 4;

// ---- you ----

function devices(d: LanyardData): string {
  const list = [
    d.active_on_discord_desktop && "desktop",
    d.active_on_discord_mobile && "mobile",
    d.active_on_discord_web && "web",
  ].filter((x): x is string => Boolean(x));
  if (d.discord_status === "offline" || list.length === 0) return "";
  if (list.length === 1) return ` on ${list[0]}`;
  return ` on ${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
}

/** Your avatar and name in front of your moving nameplate, like in Discord's member list. */
function Profile({ data, state, badges }: { data: LanyardData | null; state: ConnectionState; badges: Badge[] }) {
  if (!data) {
    return (
      <section className="id is-empty" aria-label="Discord">
        {state === "missing"
          ? "Lanyard can't see this account. Join discord.gg/lanyard with it and check the ID in src/config.ts."
          : "Connecting to Discord…"}
      </section>
    );
  }

  const user = data.discord_user;
  const plate = nameplateUrl(user);
  const plateVideo = nameplateUrl(user, true);
  // people who turned animations off on their device get the still versions
  const moving = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const frame = decorationUrl(user, moving);
  const tag = serverTag(user);
  const custom = data.activities.find((a) => a.type === CUSTOM_STATUS);
  const emoji = custom?.emoji;
  const emojiSrc = emoji ? emojiUrl(emoji) : null;
  const status = `${STATUS_LABEL[data.discord_status]}${devices(data)}`;

  return (
    <section className="id" aria-label="Discord">
      {plate && plateVideo && (
        <video key={plateVideo} className="plate" src={plateVideo} poster={plate} autoPlay={moving} muted loop playsInline aria-hidden="true" />
      )}
      <div className="avatar" title={status}>
        <img src={avatarUrl(user)} alt="" />
        {frame && <img className="frame" src={frame} alt="" />}
        <span className="dot" data-status={data.discord_status} />
      </div>
      <div className="who">
        <p className="who-name">
          <b>{config.name}</b>
          {tag && (
            <span className="tag">
              {tag.badge && <img src={tag.badge} alt="" />}
              {tag.tag}
            </span>
          )}
        </p>
        <p className="presence">
          {custom && (custom.state || emoji) ? (
            <>
              {emoji && (emojiSrc ? <img src={emojiSrc} alt={emoji.name} /> : `${emoji.name} `)}
              {custom.state}
            </>
          ) : (
            status
          )}
        </p>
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

// ---- the menu ----

// To add a page: add it to Route + PATHS in useRoute.ts, an icon in icons.tsx, and an entry here.
const ITEMS: { id: Route; Icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { id: "home", Icon: HomeIcon },
  { id: "projects", Icon: FolderIcon },
  { id: "music", Icon: MusicIcon },
  { id: "social", Icon: SocialIcon },
];

function go(e: MouseEvent<HTMLAnchorElement>, to: Route) {
  // let ctrl/cmd/shift-click and middle-click open a new tab as usual
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  navigate(to);
}

function Menu({ route, scrobbles }: { route: Route; scrobbles: number | null }) {
  const [hovered, setHovered] = useState<Route | null>(null);
  // The highlight sits on the current page and follows the mouse while it's over the menu.
  const marked = hovered ?? route;
  const { ref, style } = useMark<HTMLElement>(marked);
  const counts: Partial<Record<Route, number | null>> = {
    projects: projects.length,
    music: scrobbles,
    social: socials.length,
  };

  return (
    <nav className="menu" aria-label="Main" ref={ref} onPointerLeave={() => setHovered(null)}>
      <span className="mark" style={style} aria-hidden="true" />
      {ITEMS.map(({ id, Icon }) => (
        <a
          key={id}
          data-mark={id}
          data-on={marked === id || undefined}
          href={pathFor(id)}
          aria-current={route === id ? "page" : undefined}
          onClick={(e) => go(e, id)}
          onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(id)}
        >
          <Icon />
          {id}
          {counts[id] ? <span className="count" aria-hidden="true">{nf.format(counts[id] ?? 0)}</span> : null}
        </a>
      ))}
    </nav>
  );
}

// ---- games and other things you're doing ----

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
        {(a.details || a.state) && <span>{a.details ?? a.state}</span>}
        {a.timestamps?.start && <Elapsed since={a.timestamps.start} />}
      </span>
    </div>
  );
}

// ---- the bottom: the song, or on the home page (where the song is already big) the ones before it ----

function Song({ track }: { track: RecentTrack }) {
  return (
    <section className="side-song" aria-label="Music">
      <a className="side-cover" href={pathFor("home")} onClick={(e) => go(e, "home")} aria-label="Open the song on the home page">
        {track.image && <img key={track.image} src={track.image} alt="" />}
      </a>
      <div className="side-text">
        <div className="side-row">
          <div className="side-names" key={`${track.name}|${track.artist}`}>
            {!track.playing && <PlayingLabel track={track} />}
            <a href={track.url} target="_blank" rel="noreferrer">{track.name}</a>
            <span>{track.artist}</span>
          </div>
          {track.playing && <ListenButton small />}
        </div>
        {track.playing && <ListenNote />}
        <Lyrics track={track} />
        <Progress track={track} />
      </div>
    </section>
  );
}

function Before({ track }: { track: RecentTrack | null }) {
  const songs = useHistory(track?.name ?? null);
  if (songs.length === 0) return null;
  return (
    <section className="before">
      <h2>played before this</h2>
      <ol>
        {songs.map((s) => (
          <li key={`${s.name}|${s.artist}`}>
            <a href={s.url} target="_blank" rel="noreferrer">
              <Thumb artist={s.artist} track={s.name} image={s.image} />
              <span className="track-text">
                <b>{s.name}</b>
                <span>{s.artist}</span>
              </span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Sidebar({
  route,
  data,
  state,
  badges,
  track,
}: {
  route: Route;
  data: LanyardData | null;
  state: ConnectionState;
  badges: Badge[];
  track: RecentTrack | null;
}) {
  const doing = (data?.activities ?? []).filter(
    (a) => a.type !== CUSTOM_STATUS && !(data?.spotify && a.name === "Spotify"),
  );

  return (
    <aside className="side" data-route={route}>
      <Profile data={data} state={state} badges={badges} />
      <Menu route={route} scrobbles={track?.scrobbles ?? null} />
      {doing.map((a) => (
        <Doing key={a.id} a={a} />
      ))}
      {route !== "home" ? (
        track && <Song track={track} />
      ) : (
        <div className="side-end">
          <Before track={track} />
          <a className="button quiet" href={discordProfileUrl} target="_blank" rel="noreferrer">
            add me on discord
          </a>
        </div>
      )}
    </aside>
  );
}
