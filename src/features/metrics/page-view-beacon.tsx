"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { config } from "@/lib/config";
import { surfaceFor } from "@/lib/security/csp";

/**
 * Counts a visit to a public page (anonymous daily totals per path, see the privacy policy): the
 * path only, never the query or hash, and nothing when the visitor asks not to be tracked.
 */
export function PageViewBeacon() {
  const path = usePathname();
  useEffect(() => {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (!path || !nav.sendBeacon || nav.globalPrivacyControl || nav.doNotTrack === "1") return;
    if (surfaceFor(path) !== "marketing") return;
    nav.sendBeacon(`${config.apiBaseUrl}/v1/metrics/views`, JSON.stringify({ path }));
  }, [path]);
  return null;
}
