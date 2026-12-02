import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { Locale } from "@/i18n/config";
import { config } from "@/lib/config";
import "@/styles/globals.css";
import { SITE_NAME } from "@/lib/site";
import { COOKIE_NOTICE_SEEN_SCRIPT } from "@/features/legal/cookie-notice-seen";
import { GoogleConnectedNotice } from "./google-connected-notice";

// Fonts are downloaded at build time and served from this site (CSP font-src 'self').
// latin-ext covers Vietnamese, German, French, Spanish and Portuguese diacritics.
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "latin-ext"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin", "latin-ext"] });

export const baseMetadata: Metadata = {
  metadataBase: new URL(config.siteUrl),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
};

/**
 * The <html> and <body> shared by the two root layouts, (marketing) and (private). Having two
 * root layouts is deliberate: navigating between them is always a full page load, so a page
 * never keeps the other surface's Content Security Policy after a client-side navigation.
 */
export function RootDocument({
  locale,
  nonce,
  googleConnected,
  children,
}: {
  locale: Locale;
  /** This request's CSP nonce (private pages); the marketing CSP allows inline scripts. */
  nonce?: string;
  /** Texts of the "Google is connected" notice; without them it is not offered. */
  googleConnected?: { message: string; dismiss: string };
  children: React.ReactNode;
}) {
  return (
    // suppressHydrationWarning: the cookie notice script may mark <html> (data-cookie-notice-seen) before React hydrates.
    <html lang={locale} className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        {/* First in <body>: it runs while the page is parsed, before the cookie notice exists. */}
        <script nonce={nonce}>{COOKIE_NOTICE_SEEN_SCRIPT}</script>
        {/* Without JavaScript its OK button cannot work: every cookie is strictly necessary, so hide it. */}
        <noscript>
          <style>{"[data-cookie-notice]{display:none}"}</style>
        </noscript>
        {googleConnected && <GoogleConnectedNotice {...googleConnected} />}
        {children}
      </body>
    </html>
  );
}
