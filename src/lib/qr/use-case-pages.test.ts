import { describe, expect, it } from "vitest";
import { LOCALES } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import { QR_PAGE_PATHS } from "./type-pages";
import { USE_CASE_PAGES, USE_CASE_PATHS, industryPagePath } from "./use-case-pages";

describe("use case pages", () => {
  it("has three industry pages with English slugs that no type page uses", () => {
    expect(USE_CASE_PATHS).toEqual(["/qr-codes-for-restaurants", "/qr-codes-for-retail", "/qr-codes-for-real-estate"]);
    for (const path of USE_CASE_PATHS) expect(QR_PAGE_PATHS).not.toContain(path);
    expect(industryPagePath("retail")).toBe("/qr-codes-for-retail");
  });

  // Hubs, not rivals: every idea sends the visitor to a page that makes that code.
  it("links each idea to a published page", () => {
    const published = [...QR_PAGE_PATHS, "/barcode-generator"];
    for (const page of USE_CASE_PAGES) {
      expect(page.ideas, page.key).toHaveLength(4);
      for (const path of page.ideas) expect(published, `${page.key} ${path}`).toContain(path);
    }
  });

  // Search results show about 60 characters of title and 155 of description.
  it.each(LOCALES)("%s has every page's words, sized for search results", async (locale) => {
    const t = (await loadMessages(locale)).useCasePages;
    for (const { key } of USE_CASE_PAGES) {
      const p = t.pages[key];
      expect(`${p.title} | ProofQR`.length, `${locale} ${key} title`).toBeLessThanOrEqual(60);
      expect(p.description.length, `${locale} ${key} description`).toBeGreaterThanOrEqual(110);
      expect(p.description.length, `${locale} ${key} description`).toBeLessThanOrEqual(160);
      for (const i of [1, 2, 3, 4] as const) expect(p[`idea${i}Title`].trim(), `${locale} ${key} idea${i}`).not.toBe("");
    }
  });
});
