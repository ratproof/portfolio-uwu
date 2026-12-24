import { useEffect, useRef } from "react";

const MAX = 3; // degrees

/** Leans an element a little towards the mouse. Does nothing on touch screens or with reduced motion. */
export function useTilt<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const onMove = (e: PointerEvent) => {
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = (e.clientY / window.innerHeight) * 2 - 1;
      ref.current?.style.setProperty("--lean-x", `${(x * MAX).toFixed(2)}deg`);
      ref.current?.style.setProperty("--lean-y", `${(-y * MAX).toFixed(2)}deg`);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return ref;
}
