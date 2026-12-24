import { useEffect, useState, type MouseEvent } from "react";
import { config } from "../config";
import { SECTIONS, goTo, pathFor, type Section } from "../hooks/useSections";

function go(e: MouseEvent<HTMLAnchorElement>, to: Section) {
  // let ctrl/cmd/shift-click and middle-click open a new tab as usual
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  goTo(to);
}

export function Header({ active }: { active: Section }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header className={scrolled ? "header is-solid" : "header"}>
      <nav className="wrap" aria-label="Main">
        <a className="home-link" href="/" onClick={(e) => go(e, "home")}>
          {config.name}
        </a>
        <ul>
          {SECTIONS.filter((s) => s !== "home").map((s) => (
            <li key={s}>
              <a
                href={pathFor(s)}
                onClick={(e) => go(e, s)}
                aria-current={active === s ? "location" : undefined}
              >
                {s}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
