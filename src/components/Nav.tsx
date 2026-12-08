import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type MouseEvent,
  type SVGProps,
} from "react";
import { navigate, pathFor, type Route } from "../hooks/useRoute";
import { FolderIcon, HomeIcon, MusicIcon, SocialIcon } from "./icons";
import "./nav.css";

type Item = {
  id: Route;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
};

// To add a page: add it to Route + PATHS in useRoute.ts, an icon in icons.tsx, and an entry here.
const ITEMS: Item[] = [
  { id: "home", label: "Home", Icon: HomeIcon },
  { id: "projects", label: "Projects", Icon: FolderIcon },
  { id: "music", label: "Music", Icon: MusicIcon },
  { id: "social", label: "Social", Icon: SocialIcon },
];

// Scroll further than this (px) and the nav slides away; back at the top it returns.
const HIDE_AFTER = 120;

function go(e: MouseEvent<HTMLAnchorElement>, to: Route) {
  // let ctrl/cmd/shift-click and middle-click open a new tab as usual
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  navigate(to);
}

export function Nav({ route }: { route: Route }) {
  const listRef = useRef<HTMLDivElement>(null);
  // Where the sliding highlight sits, measured from the active link.
  const [mark, setMark] = useState<{ x: number; w: number } | null>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const update = () => setHidden(window.scrollY > HIDE_AFTER);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [route]);

  const measure = useCallback(() => {
    const active = listRef.current?.querySelector<HTMLAnchorElement>('a[aria-current="page"]');
    setMark(active ? { x: active.offsetLeft, w: active.offsetWidth } : null);
  }, []);

  useLayoutEffect(() => {
    measure();
  }, [route, measure]);

  // Re-measure when the layout changes (resize, phone/desktop switch, web font arriving).
  useEffect(() => {
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  return (
    <nav className={hidden ? "nav is-hidden" : "nav"} aria-label="Main">
      <div className="nav-list" ref={listRef}>
        {mark && (
          <span
            className="nav-mark"
            aria-hidden="true"
            style={{ width: mark.w, transform: `translateX(${mark.x}px)` }}
          />
        )}
        {ITEMS.map(({ id, label, Icon }) => (
          <a
            key={id}
            href={pathFor(id)}
            onClick={(e) => go(e, id)}
            aria-current={route === id ? "page" : undefined}
          >
            <Icon />
            <span>{label}</span>
          </a>
        ))}
      </div>
    </nav>
  );
}
