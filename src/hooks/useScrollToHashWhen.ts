"use client";

import { scrollToDocumentHash } from "@/lib/scroll-to-hash";
import { useEffect } from "react";

/** Retry scroll while hashed sections mount (session load, client navigation). */
export function useScrollToHashWhen(enabled: boolean, hash: string) {
  useEffect(() => {
    if (!enabled) return;
    if (!hash) return;

    let cancelled = false;
    let tries = 0;

    const attempt = () => {
      if (cancelled) return;
      const behavior: ScrollBehavior = tries === 0 ? "auto" : "smooth";
      if (scrollToDocumentHash(behavior) || tries >= 24) return;
      tries += 1;
      window.setTimeout(attempt, 100);
    };

    attempt();

    const onHashChange = () => {
      tries = 0;
      attempt();
    };
    window.addEventListener("hashchange", onHashChange);
    return () => {
      cancelled = true;
      window.removeEventListener("hashchange", onHashChange);
    };
  }, [enabled, hash]);
}