// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { en } from "@/i18n/messages/en";
import { config } from "@/lib/config";
import { breadcrumbJsonLd, faqJsonLd, TypeGuide, withLinks } from "./type-guide";

afterEach(cleanup);

describe("TypeGuide", () => {
  it("renders the type's steps, details and all four questions as server text", () => {
    const page = en.typePages.pages.wifi;
    render(<TypeGuide page={page} faqTitle={en.typePages.faq} locale="en" />);
    expect(screen.getByRole("heading", { name: page.howToTitle })).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByRole("heading", { name: page.detailTitle })).toBeTruthy();
    expect(screen.getByText(page.detail1)).toBeTruthy();
    expect(screen.getByText(page.detail2)).toBeTruthy();
    for (const q of [page.q1, page.q2, page.q3, page.q4]) expect(screen.getByText(q)).toBeTruthy();
    // Answers are in the HTML even while collapsed, so crawlers read them.
    expect(screen.getByText(page.a4)).toBeTruthy();
  });
});

describe("withLinks", () => {
  it("turns [anchor](/path) into a link in the visitor's language and keeps the rest as text", () => {
    render(<p>{withLinks("A [vCard code](/vcard-qr-code) is static; see [pricing](/pricing).", "vi")}</p>);
    expect(screen.getByRole("link", { name: "vCard code" }).getAttribute("href")).toBe("/vi/vcard-qr-code");
    expect(screen.getByRole("link", { name: "pricing" }).getAttribute("href")).toBe("/vi/pricing");
    expect(screen.getByText(/is static; see/)).toBeTruthy();
  });

  it("leaves text without links, and links to other sites, as plain text", () => {
    const text = "No link here, nor [there](https://example.com).";
    render(<p>{withLinks(text, "en")}</p>);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText(text)).toBeTruthy();
  });
});

describe("links in the catalogs", () => {
  it("only point to published per-type pages, are well formed, and are the same in every language", async () => {
    const { QR_PAGE_PATHS } = await import("@/lib/qr/type-pages");
    const { USE_CASE_PATHS } = await import("@/lib/qr/use-case-pages");
    const { LINK } = await import("./type-guide");
    const locales = ["en", "vi", "es", "de", "fr", "pt"] as const;
    const catalogs = await Promise.all(locales.map(async (l) => (await import(`@/i18n/messages/${l}`))[l] as typeof en));
    // Per locale: every answer's link targets, in order, keyed by its page and field.
    const targets = catalogs.map((c) =>
      Object.fromEntries(
        [...Object.entries(c.typePages.pages), ...Object.entries(c.hostedPages.pages)].flatMap(([page, text]) =>
          (["a1", "a2", "a3", "a4"] as const).map((k) => {
            const answer = text[k];
            const paths = [...answer.matchAll(LINK)].map((m) => m[2]);
            // Anything left that looks like link markup would show as raw text.
            expect(answer.replace(LINK, ""), `${page}.${k}`).not.toMatch(/\]\s*\(|\[[^\]]*\]/);
            for (const path of paths) expect([...QR_PAGE_PATHS, ...USE_CASE_PATHS], `${page}.${k}`).toContain(path);
            return [`${page}.${k}`, paths.join(" ")];
          }),
        ),
      ),
    );
    expect(Object.values(targets[0]).filter(Boolean).length).toBeGreaterThan(0);
    for (const [i, t] of targets.entries()) expect(t, locales[i]).toEqual(targets[0]);
  });
});

describe("links back to the industry pages", () => {
  it("each industry page is linked from an answer on a page it lists, in every language", async () => {
    const { USE_CASE_PAGES } = await import("@/lib/qr/use-case-pages");
    const { QR_PAGE_PATHS, TYPE_PAGES, HOSTED_PAGES } = await import("@/lib/qr/type-pages");
    const { LINK } = await import("./type-guide");
    const slugToText = (c: typeof en, path: string) => {
      const t = TYPE_PAGES.find((p) => `/${p.slug}` === path);
      if (t) return c.typePages.pages[t.type];
      const h = HOSTED_PAGES.find((p) => `/${p.slug}` === path);
      return h ? c.hostedPages.pages[h.page] : undefined;
    };
    for (const l of ["en", "vi", "es", "de", "fr", "pt"] as const) {
      const c = (await import(`@/i18n/messages/${l}`))[l] as typeof en;
      for (const hub of USE_CASE_PAGES) {
        const linked = hub.ideas
          .filter((path) => QR_PAGE_PATHS.includes(path))
          .some((path) => {
            const text = slugToText(c, path);
            return (["a1", "a2", "a3", "a4"] as const).some((k) =>
              [...(text?.[k] ?? "").matchAll(LINK)].some((m) => m[2] === `/${hub.slug}`),
            );
          });
        expect(linked, `${l} ${hub.slug}`).toBe(true);
      }
    }
  });
});

describe("breadcrumbJsonLd", () => {
  const site = config.siteUrl;
  it("links the home page and the page itself with absolute URLs in the visitor's language", () => {
    expect(breadcrumbJsonLd("vi", "/wifi-qr-code", "Mã QR Wi-Fi")).toEqual({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "ProofQR", item: `${site}/vi` },
        { "@type": "ListItem", position: 2, name: "Mã QR Wi-Fi", item: `${site}/vi/wifi-qr-code` },
      ],
    });
  });

  it("uses unprefixed URLs for English", () => {
    const items = breadcrumbJsonLd("en", "/pdf-qr-code", "PDF").itemListElement;
    expect(items.map((i) => i.item)).toEqual([`${site}/`, `${site}/pdf-qr-code`]);
  });
});

describe("faqJsonLd", () => {
  it("builds an FAQPage and keeps link anchors as plain text", () => {
    expect(faqJsonLd([["Is it free?", "Yes, see [pricing](/pricing)."]])).toEqual({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [{ "@type": "Question", name: "Is it free?", acceptedAnswer: { "@type": "Answer", text: "Yes, see pricing." } }],
    });
  });
});
