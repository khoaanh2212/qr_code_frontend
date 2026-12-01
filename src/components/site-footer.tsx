import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { localizePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { TYPE_PAGES } from "@/lib/qr/type-pages";

// 44px targets on phones (PRODUCT.md), a tighter list once a pointer is likely.
const LINK =
  "inline-flex min-h-11 items-center text-muted underline-offset-4 transition-colors duration-150 hover:text-foreground hover:underline lg:min-h-8";

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      <ul className="mt-2 flex flex-col">{children}</ul>
    </>
  );
}

/**
 * Footer of the public pages: the promise next to the mark, then the type pages (the one
 * navigation landmark for them, so crawlers and screen readers find them once), the product
 * links and the legal links, with QR Code's trademark notice set apart below.
 */
export function SiteFooter({ locale, t }: { locale: Locale; t: Messages }) {
  const item = (path: string, label: string) => (
    <li key={path}>
      <Link href={localizePath(locale, path)} className={LINK}>
        {label}
      </Link>
    </li>
  );
  return (
    // pb-28 below lg: every public page has the generator, whose fixed mobile preview bar
    // would otherwise cover the end of the footer.
    <footer className="border-t border-border text-sm">
      <div className="mx-auto max-w-6xl px-4 pt-10 pb-28 lg:pb-8">
        <div className="grid grid-cols-2 gap-x-8 gap-y-8 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="col-span-2 lg:col-span-1">
            <Link href={localizePath(locale, "/")} className="inline-flex min-h-11 items-center">
              <Logo />
            </Link>
            <p className="mt-2 max-w-xs text-pretty text-muted">{t.footer.staticForever}</p>
          </div>
          <nav aria-label={t.typePages.allTypes}>
            <Column title={t.typePages.allTypes}>
              {TYPE_PAGES.map(({ slug, type }) => item(`/${slug}`, t.typePages.pages[type].linkLabel))}
            </Column>
          </nav>
          <div>
            <Column title={t.footer.product}>
              {item("/barcode-generator", t.barcode.linkLabel)}
              {item("/pricing", t.nav.pricing)}
              {item("/report", t.footer.reportAbuse)}
            </Column>
          </div>
          <div>
            <Column title={t.footer.legal}>
              {item("/privacy", t.legal.privacyTitle)}
              {item("/terms", t.legal.termsTitle)}
            </Column>
          </div>
        </div>
        <p className="mt-10 border-t border-border pt-4 text-xs text-muted">{t.legal.trademark}</p>
      </div>
    </footer>
  );
}
