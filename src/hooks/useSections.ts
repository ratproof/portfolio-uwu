import { useEffect, useLayoutEffect, useState } from "react";

// The site is one page. Each section also has its own address (/music scrolls to the music),
// so links to the old separate pages keep working.
// To add a section: add its id here and render an element with that id in App.tsx.
export const SECTIONS = ["home", "projects", "music", "social"] as const;
export type Section = (typeof SECTIONS)[number];

export function pathFor(section: Section): string {
  return section === "home" ? "/" : `/${section}`;
}

function fromPath(): Section {
  const p = window.location.pathname.replace(/^\/+|\/+$/g, "");
  return SECTIONS.find((s) => s === p) ?? "home"; // unknown paths fall back to the top
}

function scrollToSection(section: Section, smooth: boolean) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const behavior = smooth && !calm ? "smooth" : "auto";
  if (section === "home") window.scrollTo({ top: 0, behavior });
  else document.getElementById(section)?.scrollIntoView({ behavior });
}

export function goTo(section: Section) {
  const path = pathFor(section);
  if (window.location.pathname !== path) {
    window.history.pushState({}, "", path + window.location.search);
  }
  scrollToSection(section, true);
}

/** Handles the section addresses and reports which section is on screen. */
export function useSections(): Section {
  const [active, setActive] = useState<Section>(fromPath);

  // Open at the section in the address, and settle again once the fonts have changed the layout.
  useLayoutEffect(() => {
    const start = fromPath();
    if (start === "home") return;
    window.history.scrollRestoration = "manual";
    scrollToSection(start, false);

    let moved = false;
    const onInput = () => {
      moved = true;
    };
    const events = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    events.forEach((e) => window.addEventListener(e, onInput, { passive: true }));
    document.fonts?.ready.then(() => {
      if (!moved) scrollToSection(start, false);
    });
    return () => events.forEach((e) => window.removeEventListener(e, onInput));
  }, []);

  useEffect(() => {
    const onPop = () => scrollToSection(fromPath(), false);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    // A section is "active" while it crosses the middle of the screen.
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) setActive(hit.target.id as Section);
      },
      { rootMargin: "-45% 0px -54% 0px" },
    );
    SECTIONS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  return active;
}
