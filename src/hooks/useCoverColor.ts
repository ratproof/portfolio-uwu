import { useEffect, useState } from "react";
import { coverColors, type CoverColors } from "../lib/coverColor";

/** The two standout colours of a cover. Holds the last ones until the next are ready, so it never blinks. */
export function useCoverColors(image: string | null): CoverColors | null {
  const [colors, setColors] = useState<CoverColors | null>(null);

  useEffect(() => {
    if (!image) {
      // the next song's cover may still be on its way
      const timer = window.setTimeout(() => setColors(null), 3000);
      return () => window.clearTimeout(timer);
    }
    let cancelled = false;
    void coverColors(image).then((c) => !cancelled && setColors(c));
    return () => {
      cancelled = true;
    };
  }, [image]);

  return colors;
}
