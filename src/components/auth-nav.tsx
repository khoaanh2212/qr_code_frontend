"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { localizePath, type Locale } from "@/i18n/config";
import { isSignedIn, SIGNED_IN_KEY } from "@/lib/session-hint";

const LINK = "inline-flex min-h-11 items-center px-1";

// A login or logout in another tab updates this header too.
function subscribe(onChange: () => void): () => void {
  const listener = (e: StorageEvent) => {
    if (e.key === null || e.key === SIGNED_IN_KEY) onChange();
  };
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}

/**
 * The account links of the public pages' header: "Log in" and "Sign up", or the dashboard for a
 * browser where the app noted a session (src/lib/session-hint.ts). The page is prerendered, so
 * the server always renders the signed-out links and the hint swaps them after hydration.
 */
export function AuthNav({ locale, login, signup, dashboard }: { locale: Locale; login: string; signup: string; dashboard: string }) {
  const signedIn = useSyncExternalStore(subscribe, isSignedIn, () => false);
  if (signedIn) {
    return (
      <Link href={localizePath(locale, "/app")} className={`${LINK} font-medium`}>
        {dashboard}
      </Link>
    );
  }
  return (
    <>
      <Link href={localizePath(locale, "/login")} className={LINK}>
        {login}
      </Link>
      <Link href={localizePath(locale, "/register")} className={LINK}>
        {signup}
      </Link>
    </>
  );
}
