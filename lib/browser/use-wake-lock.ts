"use client";

import { useEffect } from "react";
import { keepScreenOn } from "@/lib/browser/capabilities";

/**
 * Holds a screen wake lock while `active` is true. The browser drops the lock
 * whenever the tab is hidden, so it is requested again when the tab returns.
 */
export function useScreenWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    let release: () => void = () => undefined;
    let cancelled = false;

    const acquire = () => {
      void keepScreenOn().then((nextRelease) => {
        if (cancelled) nextRelease();
        else release = nextRelease;
      });
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") acquire();
    };

    acquire();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      release();
    };
  }, [active]);
}
