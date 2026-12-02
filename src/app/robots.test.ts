import { describe, expect, it } from "vitest";
import { LOCALES, localizePath } from "@/i18n/config";
import { TERMS_VERSION } from "@/lib/legal";
import { QR_PAGE_PATHS } from "@/lib/qr/type-pages";
import { USE_CASE_PATHS } from "@/lib/qr/use-case-pages";
import { PRIVATE_PREFIXES } from "@/lib/security/csp";
import robots from "./robots";
import sitemap from "./sitemap";

describe("robots.txt", () => {
  const rules = robots().rules;
  const disallow = new Set([rules].flat()[0]?.disallow ?? []);

  it("blocks every private page in every language, by whole segment", () => {
    for (const locale of LOCALES) {
      for (const prefix of PRIVATE_PREFIXES) {
        const path = localizePath(locale, prefix);
        expect(disallow.has(`${path}$`), path).toBe(true);
        expect(disallow.has(`${path}/`), path).toBe(true);
      }
    }
    expect(disallow.has("/app")).toBe(false);
  });
});

describe("sitemap", () => {
  it("lists the home page, every per-type and industry page, the barcode generator, pricing and the legal pages in every language with alternates", () => {
    const entries = sitemap();
    const urls = entries.map((e) => new URL(e.url).pathname).sort();
    const paths = ["/", ...QR_PAGE_PATHS, ...USE_CASE_PATHS, "/barcode-generator", "/pricing", "/privacy", "/terms"];
    expect(urls).toEqual(LOCALES.flatMap((l) => paths.map((p) => localizePath(l, p))).sort());
    expect(urls).toContain("/vi/wifi-qr-code");
    expect(urls).toContain("/vi/pdf-qr-code");
    for (const e of entries) {
      const languages = e.alternates?.languages ?? {};
      expect(Object.keys(languages).sort()).toEqual([...LOCALES, "x-default"].sort());
      expect(new URL(languages["x-default" as keyof typeof languages] as string).pathname).toBe(
        new URL(languages.en as string).pathname,
      );
    }
  });

  // Search engines trust lastmod only when it is true: only the legal pages carry a real date.
  it("dates the legal pages by their version, and no other page", () => {
    const entries = sitemap();
    for (const e of entries) {
      const legal = /\/(privacy|terms)$/.test(new URL(e.url).pathname);
      expect(e.lastModified, e.url).toBe(legal ? TERMS_VERSION : undefined);
    }
    expect(entries.filter((e) => e.lastModified)).toHaveLength(2 * LOCALES.length);
  });

  it("never lists a private page", () => {
    for (const e of sitemap()) {
      const path = new URL(e.url).pathname;
      expect(PRIVATE_PREFIXES.some((p) => path.endsWith(p))).toBe(false);
    }
  });

  it("lists the privacy policy and the terms in every language", () => {
    const urls = sitemap().map((e) => e.url);
    for (const locale of LOCALES) {
      for (const path of ["/privacy", "/terms"]) {
        expect(urls.some((u) => u.endsWith(localizePath(locale, path))), `${locale} ${path}`).toBe(true);
      }
    }
  });
});
