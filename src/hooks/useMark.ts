import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

/** Measures the child with data-mark={target}, so a highlight can slide to it. */
export function useMark<T extends HTMLElement>(target: string) {
  const ref = useRef<T>(null);
  const [mark, setMark] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  const measure = useCallback(() => {
    const el = ref.current?.querySelector<HTMLElement>(`[data-mark="${target}"]`);
    setMark(el ? { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight } : null);
  }, [target]);

  useLayoutEffect(measure, [measure]);

  // Measure again when the row changes size (window resize, phone layout, font arriving).
  useEffect(() => {
    const observer = new ResizeObserver(measure);
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [measure]);

  const style = mark
    ? { width: mark.w, height: mark.h, transform: `translate(${mark.x}px, ${mark.y}px)` }
    : { opacity: 0 };
  return { ref, style };
}
