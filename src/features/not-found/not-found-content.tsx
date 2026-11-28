"use client";

import { ArrowRight } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import { Logo } from "@/components/brand/logo";
import { DEFAULT_LOCALE, localizePath, splitLocale, type Locale } from "@/i18n/config";
import { NOT_FOUND_MESSAGES, type NotFoundMessages } from "@/i18n/not-found";

const navLink = "inline-flex min-h-11 items-center px-1 underline-offset-4 hover:underline";

/** The URL does not change while the 404 shows: nothing to subscribe to. */
const noSubscription = () => () => {};
const urlLocale = (): Locale => splitLocale(window.location.pathname).locale;

/**
 * The 404 page, laid out after qr-code-generator.com's: the site's header, a plain question and
 * the way on (the free generator, then the signed-in codes) beside an open file drawer that holds
 * an empty proof, then the footer. It has no route, so the server
 * renders English; in the browser the text switches to the language of the URL ("/vi/nope" ->
 * Vietnamese) and <html lang> and the title follow.
 */
export function NotFoundContent() {
  // The URL's language in the browser, English on the server (the page has no route there).
  const locale = useSyncExternalStore<Locale>(noSubscription, urlLocale, () => DEFAULT_LOCALE);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const t = NOT_FOUND_MESSAGES[locale];
  const path = (p: string) => localizePath(locale, p);
  return (
    <div className="flex min-h-dvh flex-col">
      {/* React places it in <head>; the route's metadata has none, so this is the page's title. */}
      <title>{t.title}</title>
      <header className="sticky top-0 z-30 border-b border-border bg-header shadow-sm">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <a href={path("/")} aria-label={t.home} className="inline-flex min-h-11 items-center">
            <Logo />
          </a>
          <div className="flex shrink-0 items-center gap-2 text-sm whitespace-nowrap sm:gap-4">
            <a href={path("/login")} className={navLink}>
              {t.login}
            </a>
            <a href={path("/register")} className={navLink}>
              {t.signup}
            </a>
          </div>
        </nav>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 content-center items-center gap-12 px-4 py-12 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-20">
        <div className="flex max-w-xl flex-col gap-4">
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{t.heading}</h1>
          <p className="text-lg text-pretty text-muted">{t.lead}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
            {/* Outlined, like the reference: on a page that went wrong, the way on is calm. */}
            <a
              href={path("/")}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-control bg-surface px-5 font-semibold transition-colors duration-150 hover:bg-foreground/5"
            >
              {t.create}
              <ArrowRight aria-hidden="true" className="size-4" />
            </a>
            <a href={path("/app")} className="inline-flex min-h-11 items-center font-medium text-accent underline-offset-4 hover:underline">
              {t.codes}
            </a>
          </div>
        </div>
        <OpenDrawer t={t} />
      </main>

      <footer className="border-t border-border px-4 py-6 text-center text-sm text-muted">
        <a href={path("/report")} className="inline-flex min-h-11 items-center underline-offset-4 hover:text-foreground hover:underline">
          {t.report}
        </a>
      </footer>
    </div>
  );
}

/**
 * A file cabinet of print proofs: two drawers closed, the third pulled open with its label
 * reading 404 and an empty proof standing in it (crop marks, a dashed place where the code
 * should be). DESIGN.md never shows a code that cannot scan, so the 404 is the code's absence.
 * Structure in Rule, what would respond in Control Edge; no teal, which is for actions.
 */
/** Top edges of the two closed drawers (each 72 tall, 12 apart). */
const CLOSED_DRAWERS_Y = [28, 112] as const;

function OpenDrawer({ t }: { t: NotFoundMessages }) {
  return (
    <svg role="img" aria-label={t.art} viewBox="0 0 360 380" className="mx-auto w-full max-w-[16rem] text-foreground sm:max-w-[24rem] lg:mr-0">
      {/* The cabinet. */}
      <rect x="56" y="12" width="248" height="300" rx="4" className="fill-surface stroke-border" strokeWidth="1.5" />
      {/* Two closed drawers, each with an index card holder and a pull. */}
      {CLOSED_DRAWERS_Y.map((y) => (
        <g key={y}>
          <rect x="72" y={y} width="216" height="72" rx="3" className="fill-white stroke-control" strokeWidth="1.5" />
          <rect x="152" y={y + 12} width="56" height="22" rx="2" fill="none" className="stroke-border" strokeWidth="1.5" />
          <path d={`M160 ${y + 20}h40 M160 ${y + 27}h26`} className="stroke-border" strokeWidth="2" strokeLinecap="round" />
          <rect x="150" y={y + 46} width="60" height="8" rx="4" className="fill-control" />
        </g>
      ))}
      {/* The open drawer's empty slot in the cabinet. */}
      <rect x="72" y="196" width="216" height="100" rx="3" className="fill-border/40" />
      {/* The drawer's sides, pulled out toward the viewer. */}
      <path d="M72 296 L52 330 M288 296 L308 330" className="stroke-control" strokeWidth="1.5" />
      {/* The proof standing in the drawer: paper, crop marks, the empty place of the code. */}
      <g>
        <rect x="116" y="212" width="128" height="104" rx="2" className="fill-white stroke-border" strokeWidth="1.5" />
        <path d="M108 226v-22h22 M230 204h22v22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" />
        <rect x="152" y="226" width="56" height="56" rx="2" fill="none" className="stroke-control" strokeWidth="1.5" strokeDasharray="5 5" />
      </g>
      {/* The drawer front, over the proof's foot, with its label: 404. */}
      <rect x="44" y="300" width="272" height="66" rx="3" className="fill-white stroke-control" strokeWidth="1.5" />
      <rect x="136" y="306" width="88" height="34" rx="2" className="fill-surface stroke-border" strokeWidth="1.5" />
      <text x="180" y="331" textAnchor="middle" className="fill-foreground" fontSize="24" fontWeight="600" letterSpacing="0.5">
        404
      </text>
      <rect x="150" y="350" width="60" height="8" rx="4" className="fill-control" />
    </svg>
  );
}
