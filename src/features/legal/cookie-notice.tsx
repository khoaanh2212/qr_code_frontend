"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { localizePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";

import { COOKIE_NOTICE_KEY } from "./cookie-notice-seen";

/**
 * The first-visit notice of which cookies the site sets (backend PLAN item 59, asked for like
 * qr-code-generator.com's). Every cookie is strictly necessary, so there is nothing to refuse:
 * "Got it" only hides it, remembered in this browser. Not modal: a bar fixed to the bottom of the
 * window like QRCode Monkey's (user's request, 2026-12-07), above the app's own bottom bars until
 * it is dismissed. First in the document, so keyboard users still meet it first. It is in the server HTML, the same
 * for everyone (cached public pages); COOKIE_NOTICE_SEEN_SCRIPT hides it before the first paint
 * for a visitor who already understood it, so it never appears or vanishes after load.
 */
export function CookieNotice({ t, locale }: { t: Messages["legal"]["cookies"]; locale: Locale }) {
  const [open, setOpen] = useState(true);
  const titleId = useId();
  useEffect(() => {
    let seen = false;
    try {
      seen = localStorage.getItem(COOKIE_NOTICE_KEY) === "ok";
    } catch {
      // Storage blocked: keep it; "OK" then hides it for this page view.
    }
    // Already hidden by COOKIE_NOTICE_SEEN_SCRIPT; this drops it from the tree.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (seen) setOpen(false);
  }, []);
  // While it shows, its height is --cookie-bar-h (globals.css): the page and its focus keep clear
  // of it, and the app's own bottom bars sit on top of it.
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = bar.current;
    if (!open || !el) return;
    const root = document.documentElement;
    const measure = () => root.style.setProperty("--cookie-bar-h", `${el.offsetHeight}px`);
    measure();
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    observer?.observe(el);
    return () => {
      observer?.disconnect();
      root.style.removeProperty("--cookie-bar-h");
    };
  }, [open]);
  if (!open) return null;
  function accept() {
    try {
      localStorage.setItem(COOKIE_NOTICE_KEY, "ok");
    } catch {
      // Storage blocked: hidden until the next page load.
    }
    setOpen(false);
  }
  return (
    <section
      ref={bar}
      data-cookie-notice
      aria-labelledby={titleId}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgb(0_0_0/0.08)]"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 md:flex-row md:items-center md:gap-8">
        <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
          <h2 id={titleId} className="font-semibold">
            {t.title}
          </h2>
          <p className="text-pretty text-muted">{t.text}</p>
        </div>
        {/* Only strictly necessary cookies: nothing to accept or set, so no "accept all" or settings. */}
        <div className="flex flex-wrap items-center gap-3 md:shrink-0">
          <Link
            href={`${localizePath(locale, "/privacy")}#cookies`}
            className="inline-flex min-h-11 items-center rounded-md border border-control bg-surface px-4 text-sm font-semibold text-accent hover:bg-accent-soft"
          >
            {t.more}
          </Link>
          <Button onClick={accept}>{t.accept}</Button>
        </div>
      </div>
    </section>
  );
}
