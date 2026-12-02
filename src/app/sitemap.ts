import type { MetadataRoute } from "next";
import { DEFAULT_LOCALE, LOCALES, localizePath } from "@/i18n/config";
import { config } from "@/lib/config";
import { TERMS_VERSION } from "@/lib/legal";
import { QR_PAGE_PATHS } from "@/lib/qr/type-pages";
import { USE_CASE_PATHS } from "@/lib/qr/use-case-pages";

/** Public pages only, one entry per locale with its alternates; private pages are never listed. */
const PUBLIC_PATHS = ["/", ...QR_PAGE_PATHS, ...USE_CASE_PATHS, "/barcode-generator", "/pricing", "/privacy", "/terms"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.flatMap((path) => {
    // Same alternates as the pages' <link rel="alternate"> (src/i18n/metadata.ts), x-default included.
    const languages: Record<string, string> = Object.fromEntries(
      LOCALES.map((l) => [l, `${config.siteUrl}${localizePath(l, path)}`]),
    );
    languages["x-default"] = `${config.siteUrl}${localizePath(DEFAULT_LOCALE, path)}`;
    // Only the legal pages have a real date (their version); a made-up one teaches crawlers to ignore lastmod.
    const lastModified = path === "/privacy" || path === "/terms" ? TERMS_VERSION : undefined;
    return LOCALES.map((locale) => ({
      url: `${config.siteUrl}${localizePath(locale, path)}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: path === "/" ? 1 : 0.8,
      alternates: { languages },
    }));
  });
}
