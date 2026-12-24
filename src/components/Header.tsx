import { useEffect, useState, type MouseEvent } from "react";
import { config } from "../config";
import { ROUTES, navigate, pathFor, type Route } from "../hooks/useRoute";

function go(e: MouseEvent<HTMLAnchorElement>, to: Route) {
  // let ctrl/cmd/shift-click and middle-click open a new tab as usual
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  navigate(to);
}

export function Header({ route }: { route: Route }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [route]);

  return (
    <header className={scrolled ? "header is-solid" : "header"}>
      <nav className="wrap" aria-label="Main">
        <a href="/" onClick={(e) => go(e, "home")} aria-current={route === "home" ? "page" : undefined}>
          {config.name}
        </a>
        <ul>
          {ROUTES.filter((r) => r !== "home").map((r) => (
            <li key={r}>
              <a
                href={pathFor(r)}
                onClick={(e) => go(e, r)}
                aria-current={route === r ? "page" : undefined}
              >
                {r}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
