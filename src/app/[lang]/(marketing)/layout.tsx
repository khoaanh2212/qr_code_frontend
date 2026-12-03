import type { Metadata } from "next";
import Link from "next/link";
import { AuthNav } from "@/components/auth-nav";
import { Logo } from "@/components/brand/logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { baseMetadata, RootDocument } from "@/components/root-document";
import { SiteFooter } from "@/components/site-footer";
import { CookieNotice } from "@/features/legal/cookie-notice";
import { PageViewBeacon } from "@/features/metrics/page-view-beacon";
import { LOCALES, localizePath } from "@/i18n/config";
import { getLocale, getMessages } from "@/i18n/server";

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getMessages();
  return { ...baseMetadata, description: t.home.description };
}

/**
 * Root layout of the public pages: prerendered per locale and cached at the CDN, indexed.
 * Rules (see README): no user-supplied content, no request input, only `publicApi` (no
 * cookies). Links into the private pages are full page loads (other root layout).
 */
export default async function MarketingLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  const t = await getMessages();
  return (
    <RootDocument locale={locale} googleConnected={{ message: t.auth.googleConnected, dismiss: t.auth.noticeDismiss }}>
      <CookieNotice t={t.legal.cookies} locale={locale} />
      <PageViewBeacon />
      <header className="site-header sticky top-0 z-30 border-b border-border bg-header shadow-sm">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-2 sm:gap-4 px-4 py-3">
          <Link href={localizePath(locale, "/")} className="inline-flex min-h-11 items-center">
            <Logo />
          </Link>
          <div className="flex shrink-0 items-center gap-1 text-sm whitespace-nowrap sm:gap-4">
            {/* On narrow screens the footer carries it: the header row keeps the logo in view. */}
            <Link href={localizePath(locale, "/pricing")} className="hidden min-h-11 items-center px-1 sm:inline-flex">
              {t.nav.pricing}
            </Link>
            <LanguageSwitcher locale={locale} label={t.nav.language} />
            <AuthNav locale={locale} login={t.nav.login} signup={t.nav.signup} dashboard={t.nav.dashboard} />
          </div>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-10">{children}</main>
      <SiteFooter locale={locale} t={t} />
    </RootDocument>
  );
}
