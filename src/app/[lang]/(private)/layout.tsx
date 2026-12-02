import type { Metadata } from "next";
import { headers } from "next/headers";
import { baseMetadata, RootDocument } from "@/components/root-document";
import { renderPerRequest } from "@/features/auth/private-shell";
import { CookieNotice } from "@/features/legal/cookie-notice";
import { LegalFooter } from "@/features/legal/legal-footer";
import { LOCALES } from "@/i18n/config";
import { getLocale, getMessages } from "@/i18n/server";

export const metadata: Metadata = { ...baseMetadata, robots: { index: false, follow: false } };

// Allowed to block: rendered per request so every script carries the CSP nonce.
export const instant = false;

// Cache Components needs at least one value per root param; pages still render per request.
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

/**
 * Root layout of the private pages (auth pages and the logged-in app): strict CSP with a
 * per-request nonce, no third-party scripts, `sessionApi` only.
 */
export default async function PrivateLayout({ children }: LayoutProps<"/[lang]">) {
  await renderPerRequest();
  const t = await getMessages();
  const locale = await getLocale();
  return (
    <RootDocument locale={locale} nonce={(await headers()).get("x-nonce") ?? undefined} googleConnected={{ message: t.auth.googleConnected, dismiss: t.auth.noticeDismiss }}>
      <CookieNotice t={t.legal.cookies} locale={locale} />
      {children}
      {/* A page with a bar fixed to the bottom (data-fixed-bar) keeps the footer above it. */}
      <footer className="flex flex-col gap-1 border-t border-border px-4 py-6 text-center text-sm text-muted [body:has([data-fixed-bar])_&]:pb-[calc(12rem+env(safe-area-inset-bottom))] max-lg:[body:has([data-fixed-bar-small])_&]:pb-[calc(45dvh+1rem)]">
        <LegalFooter t={t.legal} locale={locale} />
      </footer>
    </RootDocument>
  );
}
