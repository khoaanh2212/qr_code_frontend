import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/brand/logo";
import { localizePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { qrPageLinks, TYPE_PAGES } from "@/lib/qr/type-pages";
import { USE_CASE_PAGES } from "@/lib/qr/use-case-pages";
import { SITE_NAME } from "@/lib/site";

// 44px targets on phones (PRODUCT.md), a tighter list once a pointer is likely.
const LINK =
  "inline-flex min-h-11 items-center text-white/85 underline-offset-4 transition-colors duration-150 hover:text-white hover:underline focus-visible:outline-white lg:min-h-8";

function Column({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <h2 className="text-xs font-bold tracking-widest text-white uppercase">{title}</h2>
      {children}
    </div>
  );
}

/**
 * Footer of the public pages, laid out after qr-code-generator.com's footer (DESIGN.md "The
 * Footer Exception"): an Azure Strong band with the mark and promise, the type pages split into static
 * codes and hosted pages (the one navigation landmark for them, so crawlers and screen readers
 * find them once), product and legal stacked in one column, and QR Code's trademark notice below.
 */
export function SiteFooter({ locale, t }: { locale: Locale; t: Messages }) {
  const list = (links: { path: string; label: string }[], layout = "flex flex-col") => (
    <ul className={`mt-3 ${layout}`}>
      {links.map(({ path, label }) => (
        <li key={path}>
          <Link href={localizePath(locale, path)} className={LINK}>
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
  const types = qrPageLinks(t);
  return (
    // pb-28 below lg: every public page has the generator, whose fixed mobile preview bar
    // would otherwise cover the end of the footer.
    <footer className="bg-accent-strong text-sm text-white">
      <div className="mx-auto max-w-6xl px-4 pt-12 pb-28 lg:pb-10">
        <div className="grid gap-x-10 gap-y-10 lg:grid-cols-[1fr_3fr_1fr]">
          <div>
            <Link href={localizePath(locale, "/")} className="inline-flex min-h-11 items-center gap-2 font-semibold tracking-tight [--accent:#ffffff]">
              <LogoMark />
              {SITE_NAME}
            </Link>
            <p className="mt-2 max-w-xs text-pretty text-white/85">{t.footer.staticForever}</p>
          </div>
          {/* Lists fill column by column; on phones each list takes the full width in two columns.
              The row counts fit 7 static and 14 hosted pages: a new page adds a column, so revisit them. */}
          <nav aria-label={t.typePages.allTypes} className="grid gap-x-6 gap-y-10 sm:grid-cols-3">
            <Column title={t.home.types.staticTitle}>
              {list(types.slice(0, TYPE_PAGES.length), "grid grid-flow-col grid-rows-4 gap-x-6 sm:flex sm:flex-col")}
            </Column>
            <Column title={t.home.types.hostedTitle} className="sm:col-span-2">
              {list(types.slice(TYPE_PAGES.length), "grid grid-flow-col grid-rows-7 gap-x-6")}
            </Column>
          </nav>
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-1 lg:content-start">
            <Column title={t.useCasePages.title}>
              {list(USE_CASE_PAGES.map(({ slug, key }) => ({ path: `/${slug}`, label: t.useCasePages.pages[key].linkLabel })))}
            </Column>
            <Column title={t.footer.product}>
              {list([
                { path: "/pricing", label: t.nav.pricing },
                { path: "/barcode-generator", label: t.barcode.linkLabel },
              ])}
            </Column>
            <Column title={t.footer.legal}>
              {list([
                { path: "/privacy", label: t.legal.privacyTitle },
                { path: "/terms", label: t.legal.termsTitle },
                { path: "/report", label: t.footer.reportAbuse },
              ])}
            </Column>
          </div>
        </div>
        <p className="mt-10 border-t border-white/25 pt-5 text-xs text-white/85">{t.legal.trademark}</p>
      </div>
    </footer>
  );
}
