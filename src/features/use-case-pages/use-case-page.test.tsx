// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { localizePath } from "@/i18n/config";
import { en } from "@/i18n/messages/en";
import { USE_CASE_PAGES } from "@/lib/qr/use-case-pages";

vi.mock("@/i18n/server", () => ({
  getLocale: async () => "vi",
  getMessages: async () => en,
}));

const { industryPageMetadata, UseCasePage } = await import("./use-case-page");

const MARKETING = join(process.cwd(), "src/app/[lang]/(marketing)");

afterEach(cleanup);

describe("use case routes", () => {
  it.each(USE_CASE_PAGES)("$slug has its own page and share image", ({ slug, key }) => {
    const page = join(MARKETING, slug, "page.tsx");
    expect(existsSync(page), page).toBe(true);
    const source = readFileSync(page, "utf8");
    expect(source).toContain(`industryPageMetadata("${key}")`);
    expect(source).toContain(`<UseCasePage useCase="${key}" />`);
    const image = readFileSync(join(MARKETING, slug, "opengraph-image.tsx"), "utf8");
    expect(image).toContain(`export { alt, contentType, size } from "@/features/og/share-image";`);
    expect(image).toContain(`export default shareImageFor((t) => t.useCasePages.pages.${key}.linkLabel);`);
  });
});

describe("industryPageMetadata", () => {
  it("gives each page its own title, description, canonical and alternates", async () => {
    const meta = await industryPageMetadata("restaurants");
    expect(meta.title).toEqual({ absolute: `${en.useCasePages.pages.restaurants.title} | ProofQR` });
    expect(meta.description).toBe(en.useCasePages.pages.restaurants.description);
    expect(meta.alternates?.canonical).toBe("/vi/qr-codes-for-restaurants");
    expect(meta.alternates?.languages).toMatchObject({ en: "/qr-codes-for-restaurants", "x-default": "/qr-codes-for-restaurants" });
    expect(meta.openGraph).toBeUndefined();
  });
});

describe("UseCasePage", () => {
  it.each(USE_CASE_PAGES)("$key leads to the page that makes each of its four codes", async ({ key, ideas }) => {
    const text = en.useCasePages.pages[key];
    const { container } = render(await UseCasePage({ useCase: key }));
    expect(screen.getByRole("heading", { level: 1, name: text.title })).toBeTruthy();
    expect(screen.getByRole("link", { name: en.useCasePages.cta }).getAttribute("href")).toBe("/vi");
    const list = within(screen.getByRole("heading", { name: en.useCasePages.ideasTitle }).parentElement as HTMLElement).getByRole("list");
    const links = within(list).getAllByRole("link");
    // Each row is named by its title and the page it opens (never an empty label).
    expect(links.map((a) => a.getAttribute("href"))).toEqual(ideas.map((p) => localizePath("vi", p)));
    links.forEach((a, i) => {
      const n = (i + 1) as 1 | 2 | 3 | 4;
      expect(a.textContent).toContain(text[`idea${n}Title`]);
      expect(document.getElementById(`idea-${n}-target`)?.textContent?.trim()).not.toBe("");
    });
    const ld = [...container.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent ?? "{}"));
    expect(ld.map((d) => d["@type"])).toEqual(expect.arrayContaining(["BreadcrumbList", "FAQPage"]));
  });
});
