import { useEffect, useState } from "react";
import { coverColor } from "../lib/coverColor";

/** The standout colour of a cover. Holds the last one until the next is ready, so it never blinks. */
export function useCoverColor(image: string | null): string | null {
  const [color, setColor] = useState<string | null>(null);

  useEffect(() => {
    if (!image) {
      // the next song's cover may still be on its way
      const timer = window.setTimeout(() => setColor(null), 3000);
      return () => window.clearTimeout(timer);
    }
    let cancelled = false;
    void coverColor(image).then((c) => !cancelled && setColor(c));
    return () => {
      cancelled = true;
    };
  }, [image]);

  return color;
}

export type Tint = (color: string | null) => void;

/** Colours the silk with a cover while the page is open. */
export function useTint(image: string | null, onTint: Tint) {
  const color = useCoverColor(image);
  useEffect(() => onTint(color), [color, onTint]);
  useEffect(() => () => onTint(null), [onTint]); // back to normal when you leave the page
}
