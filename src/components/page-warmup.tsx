"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { shouldWarm, warmPages } from "@/lib/page-cache";

/**
 * While online, keeps the board, today's schedule, the exams list and today's students'
 * cards cached on the phone (at most once a minute, on page changes and when the network
 * comes back), so a payment can be taken after a cold start with no network.
 */
export function PageWarmup() {
  const pathname = usePathname();
  const last = useRef<number | null>(null);

  useEffect(() => {
    function tryWarm() {
      if (!shouldWarm(last.current, Date.now(), navigator.onLine)) return;
      if (warmPages()) last.current = Date.now();
    }
    tryWarm();
    // The first visit installs the worker; warm as soon as it controls the page.
    navigator.serviceWorker?.addEventListener("controllerchange", tryWarm);
    window.addEventListener("online", tryWarm);
    return () => {
      navigator.serviceWorker?.removeEventListener("controllerchange", tryWarm);
      window.removeEventListener("online", tryWarm);
    };
  }, [pathname]);

  return null;
}
