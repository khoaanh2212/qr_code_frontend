"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { localizePath, type Locale } from "@/i18n/config";
import { isSignedIn, SIGNED_IN_KEY } from "@/lib/session-hint";

// Pills after the reference header: the way in outlined, sign-up filled; outlines follow the text
// colour, so they read on the light header and on the home page's Navy band alike.
const LINK = "inline-flex min-h-11 items-center rounded-full border border-current px-2 font-medium sm:px-4";
const SIGNUP = "inline-flex min-h-11 items-center rounded-full bg-accent px-2.5 font-semibold text-accent-foreground ring-1 ring-white/40 hover:bg-accent-strong sm:px-4";

// A login or logout in another tab updates this header too.
function subscribe(onChange: () => void): () => void {
  const listener = (e: StorageEvent) => {
    if (e.key === null || e.key === SIGNED_IN_KEY) onChange();
  };
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}

/** Whether this browser has the app's signed-in hint; false on the server and before hydration. */
export function useSignedInHint(): boolean {
  return useSyncExternalStore(subscribe, isSignedIn, () => false);
}

/**
 * The account links of the public pages' header: "Log in" and "Sign up", or the dashboard for a
 * browser where the app noted a session (src/lib/session-hint.ts). The page is prerendered, so
 * the server always renders the signed-out links and the hint swaps them after hydration.
 */
export function AuthNav({ locale, login, signup, dashboard }: { locale: Locale; login: string; signup: string; dashboard: string }) {
  const signedIn = useSignedInHint();
  if (signedIn) {
    return (
      <Link href={localizePath(locale, "/app")} className={LINK}>
        {dashboard}
      </Link>
    );
  }
  return (
    <>
      <Link href={localizePath(locale, "/login")} className={LINK}>
        {login}
      </Link>
      <Link href={localizePath(locale, "/register")} className={SIGNUP}>
        {signup}
      </Link>
    </>
  );
}
