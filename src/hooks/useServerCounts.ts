import { useEffect, useState } from "react";
import { fetchServerCounts, type ServerCounts } from "../lib/socialMedia";

/** Live member and online counts for a Discord invite. Null until they load, or if they can't. */
export function useServerCounts(invite: string): ServerCounts | null {
  const [counts, setCounts] = useState<ServerCounts | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchServerCounts(invite)
      .then((c) => !cancelled && setCounts(c))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [invite]);

  return counts;
}
