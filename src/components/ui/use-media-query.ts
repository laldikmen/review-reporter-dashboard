"use client";

import { useSyncExternalStore } from "react";

/**
 * True when the media query matches. On the server (and during hydration)
 * it returns `serverValue`, then follows the real screen.
 */
export function useMediaQuery(query: string, serverValue = true): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}
