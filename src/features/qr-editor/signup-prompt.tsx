"use client";

import { ArrowLeft, Link2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { localizePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";

/**
 * In place of the generator after Download while "Track scans" is on and nobody is signed in,
 * after qr-code-generator.com: sign up (or log in) to get the code, the code itself in view.
 * Both links come back to "New code", which makes the code from the hand-off by itself.
 */
export function SignupPrompt({
  t,
  locale,
  src,
  destination,
  onBack,
}: {
  t: Messages["generator"]["signupPrompt"];
  locale: Locale;
  /** The preview image (a blob: URL), or null while none is drawn. */
  src: string | null;
  destination: string;
  onBack: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  // The generator under the visitor's focus is gone: start them at the prompt.
  useEffect(() => headingRef.current?.focus(), []);
  const back = encodeURIComponent(localizePath(locale, "/app/codes/new"));
  return (
    <section aria-labelledby="signup-prompt-title" className="grid overflow-hidden rounded-lg border border-border bg-surface md:grid-cols-2">
      <div className="flex flex-col items-start gap-4 p-6 sm:p-8">
        <button
          type="button"
          onClick={onBack}
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-muted hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {t.back}
        </button>
        <h2 id="signup-prompt-title" ref={headingRef} tabIndex={-1} className="text-2xl font-semibold tracking-tight text-balance">
          {t.title}
        </h2>
        <p className="max-w-prose text-pretty text-muted">{t.text}</p>
        <div className="flex w-full flex-col gap-3 sm:w-auto">
          <Link
            href={`${localizePath(locale, "/register")}?return_to=${back}`}
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-accent px-6 font-semibold text-accent-foreground hover:bg-accent-strong"
          >
            {t.signup}
          </Link>
          <Link
            href={`${localizePath(locale, "/login")}?return_to=${back}`}
            className="inline-flex min-h-12 items-center justify-center rounded-full border border-control px-6 font-medium hover:bg-foreground/5"
          >
            {t.login}
          </Link>
        </div>
      </div>
      <div className="order-first flex items-center justify-center bg-accent-soft p-6 sm:p-8 md:order-none">
        <figure className="flex w-full max-w-64 flex-col items-center gap-3 rounded-lg border border-border bg-surface p-4">
          <figcaption className="text-xs font-bold tracking-widest uppercase">{t.yourCode}</figcaption>
          {src && (
            // A blob: URL from the API; next/image cannot optimize it.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="" className="aspect-square w-full bg-white object-contain" />
          )}
          <p className="flex max-w-full items-center gap-1.5 text-sm text-muted">
            <Link2 aria-hidden="true" className="size-4 shrink-0" />
            <span className="truncate">{destination}</span>
          </p>
        </figure>
      </div>
    </section>
  );
}
