import { ArrowRight, Download, FileText, Infinity as InfinityIcon, IdCard, Megaphone, Package, ScanLine, Store, UserRound, UtensilsCrossed, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { localizePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { HeroArt } from "./hero-art";

type T = Messages["home"];

/**
 * The home page's sections after qr-code-generator.com's home (user's decision, 2026-12-01;
 * DESIGN.md "The Home Exception"), in ProofQR's colours and words. All server-rendered text:
 * search engines read it, and no section fetches anything.
 */

/**
 * The full-width Navy band over its cover art that holds a page's title and generator (home and
 * the per-type pages). The site header sits on it until the page scrolls (globals.css, .hero-band).
 */
export function HeroBand({ labelledBy, children }: { labelledBy: string; children: ReactNode }) {
  return (
    <section aria-labelledby={labelledBy} className="hero-band relative -mt-8 mx-[calc(50%-50vw)] overflow-hidden bg-navy text-white sm:-mt-10">
      <HeroArt />
      <div className="relative mx-auto flex max-w-6xl flex-col gap-8 px-4 pt-10 pb-12 sm:pt-14">{children}</div>
    </section>
  );
}

/** The home page's band: its title above the generator, three promises under it. */
export function HomeHero({ t, children }: { t: T; children: ReactNode }) {
  const promises: [LucideIcon, string][] = [
    [InfinityIcon, t.promises.forever],
    [UserRound, t.promises.noSignUp],
    [Download, t.promises.formats],
  ];
  return (
    <HeroBand labelledBy="home-title">
        <header className="flex flex-col items-center gap-3 text-center">
          <h1 id="home-title" className="text-xl font-bold tracking-wide text-[#38bdf8] uppercase sm:text-2xl">
            {t.title}
          </h1>
          <p className="max-w-2xl text-lg text-pretty">{t.intro}</p>
        </header>
        {/* The generator brings its own frame, type tabs and white card (QrEditor). */}
        {children}
        <ul className="flex flex-wrap justify-center gap-x-10 gap-y-3 pt-2">
          {promises.map(([Icon, text]) => (
            <li key={text} className="flex items-center gap-2 text-sm font-medium">
              <Icon aria-hidden="true" className="size-5 text-[#38bdf8]" />
              {text}
            </li>
          ))}
        </ul>
    </HeroBand>
  );
}

/** Where a printed code goes, each idea leading to its page: a row that scrolls sideways. */
export function UseCases({ t, locale }: { t: T; locale: Locale }) {
  const u = t.useCases;
  const cards: [LucideIcon, string, string, string][] = [
    [IdCard, u.cards.title, u.cards.text, "/business-card-qr-code"],
    [UtensilsCrossed, u.menus.title, u.menus.text, "/menu-qr-code"],
    [Megaphone, u.flyers.title, u.flyers.text, "/event-qr-code"],
    [FileText, u.brochures.title, u.brochures.text, "/pdf-qr-code"],
    [Package, u.packaging.title, u.packaging.text, "/video-qr-code"],
    [Store, u.windows.title, u.windows.text, "/business-qr-code"],
  ];
  return (
    <section aria-labelledby="use-cases-heading" className="flex flex-col gap-5">
      <h2 id="use-cases-heading" className="text-2xl font-semibold tracking-tight">
        {u.title}
      </h2>
      {/* Scrolls sideways on narrow screens, snapping to a card; a grid from lg. */}
      <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 lg:mx-0 lg:scroll-px-0 lg:grid lg:grid-cols-6 lg:overflow-visible lg:px-0">
        {cards.map(([Icon, title, text, path]) => (
          <li key={path} className="w-60 shrink-0 snap-start lg:w-auto">
            <Link
              href={localizePath(locale, path)}
              className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-surface transition-colors duration-150 hover:border-foreground/40"
            >
              <span aria-hidden="true" className="flex aspect-[4/3] items-center justify-center bg-accent-soft">
                <Icon className="size-12 text-accent transition-transform duration-200 group-hover:scale-110 motion-reduce:transition-none" strokeWidth={1.5} />
              </span>
              <span className="flex flex-1 flex-col gap-1 p-4">
                <span className="font-semibold">{title}</span>
                <span className="text-sm text-pretty text-muted">{text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The basics for someone new to QR codes: a picture of the moment, three questions beside it. */
export function QrBasics({ t }: { t: T }) {
  const b = t.basics;
  const items = [
    [b.q1, b.a1],
    [b.q2, b.a2],
    [b.q3, b.a3],
  ];
  return (
    <section aria-labelledby="basics-heading" className="flex flex-col gap-8">
      <header className="flex flex-col items-center gap-2 text-center">
        <h2 id="basics-heading" className="text-3xl font-semibold tracking-tight text-balance">
          {b.title}
        </h2>
        <p className="max-w-prose text-pretty text-muted">{b.intro}</p>
      </header>
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <div aria-hidden="true" className="flex aspect-[16/9] items-center justify-center rounded-lg bg-accent-soft lg:aspect-auto lg:h-full lg:min-h-64">
          <ScanLine className="size-28 text-accent" strokeWidth={1.25} />
        </div>
        <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
          {items.map(([q, a], i) => (
            <details key={q} open={i === 0} className="group px-4">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 font-medium [&::-webkit-details-marker]:hidden">
                {q}
                <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-muted transition-transform duration-150 group-open:rotate-90 motion-reduce:transition-none" />
              </summary>
              <p className="max-w-prose pb-4 text-pretty text-muted">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/** What a paid plan adds, on a Signal Blue band, with the way to the plans. */
export function CtaBand({ t, locale }: { t: T; locale: Locale }) {
  return (
    <section aria-labelledby="cta-heading" className="flex flex-col items-center gap-4 rounded-lg bg-accent px-6 py-10 text-center text-accent-foreground sm:px-10">
      <h2 id="cta-heading" className="text-2xl font-semibold tracking-tight text-balance">
        {t.cta.title}
      </h2>
      <p className="max-w-2xl text-pretty">{t.cta.text}</p>
      <Link
        href={localizePath(locale, "/pricing")}
        className="inline-flex min-h-11 items-center gap-2 rounded-md bg-surface px-5 font-semibold text-foreground hover:bg-surface/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-surface"
      >
        {t.cta.button}
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </section>
  );
}
