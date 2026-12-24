import { useState, type ComponentType, type MouseEvent, type SVGProps } from "react";
import { useMark } from "../hooks/useMark";
import { navigate, pathFor, type Route } from "../hooks/useRoute";
import { avatarUrl, type LanyardData } from "../lib/lanyard";
import { FolderIcon, HomeIcon, MusicIcon, SocialIcon } from "./icons";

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

export function Nav({ route, data }: { route: Route; data: LanyardData | null }) {
  const [hovered, setHovered] = useState<Route | null>(null);
  // The highlight sits on the current page and follows the mouse while it's over the bar.
  const { ref, style } = useMark<HTMLDivElement>(hovered ?? route);

  return (
    <nav className="nav" aria-label="Main">
      <div className="nav-list" ref={ref} onPointerLeave={() => setHovered(null)}>
        <span className="mark" style={style} aria-hidden="true" />
        {ITEMS.map(({ id, Icon }) => (
          <a
            key={id}
            data-mark={id}
            href={pathFor(id)}
            aria-current={route === id ? "page" : undefined}
            onClick={(e) => go(e, id)}
            onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(id)}
          >
            {id === "home" && data ? (
              <span className="nav-avatar">
                <img src={avatarUrl(data.discord_user)} alt="" />
                <span className="dot" data-status={data.discord_status} />
              </span>
            ) : (
              <Icon />
            )}
            {id}
          </a>
        ))}
      </div>
    </nav>
  );
}
