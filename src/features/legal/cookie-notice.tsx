"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { localizePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";

import { COOKIE_NOTICE_KEY } from "./cookie-notice-seen";

/**
 * The first-visit notice of which cookies the site sets (backend PLAN item 59, asked for like
 * qr-code-generator.com's). Every cookie is strictly necessary, so there is nothing to refuse:
 * "OK" only hides it, remembered in this browser. Not modal, and in the page's flow above the
 * header: it pushes the page down instead of covering fixed bars (the generator's preview bar,
 * the app's action bars), and keyboard users meet it first. It is in the server HTML, the same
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
      data-cookie-notice
      aria-labelledby={titleId}
      className="border-b border-border bg-surface px-4 py-3"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
          <h2 id={titleId} className="font-semibold">
            {t.title}
          </h2>
          <p className="text-pretty text-muted">
            {t.text}{" "}
            <Link href={`${localizePath(locale, "/privacy")}#cookies`} className="font-medium text-accent underline-offset-4 hover:underline">
              {t.more}
            </Link>
          </p>
        </div>
        <Button onClick={accept} className="sm:shrink-0">
          {t.accept}
        </Button>
      </div>
    </section>
  );
}
