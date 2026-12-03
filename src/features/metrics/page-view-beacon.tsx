"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { config } from "@/lib/config";
import { surfaceFor } from "@/lib/security/csp";

/**
 * Counts a visit to a public page (anonymous daily totals per path, see the privacy policy): the
 * path only, never the query or hash, and nothing when the visitor asks not to be tracked.
 * fetch with keepalive instead of sendBeacon: sendBeacon always sends cookies, and a signed-in
 * visitor's session must never reach the counter.
 */
export function PageViewBeacon() {
  const path = usePathname();
  useEffect(() => {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (!path || nav.globalPrivacyControl || nav.doNotTrack === "1") return;
    if (surfaceFor(path) !== "marketing") return;
    // text/plain and no-cors: a simple request, no preflight; the answer is never read.
    fetch(`${config.apiBaseUrl}/v1/metrics/views`, {
      method: "POST",
      body: JSON.stringify({ path }),
      headers: { "Content-Type": "text/plain" },
      credentials: "omit",
      keepalive: true,
      mode: "no-cors",
    }).catch(() => undefined);
  }, [path]);
  return null;
}
