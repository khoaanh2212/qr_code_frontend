// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { en } from "@/i18n/messages/en";

vi.mock("@/i18n/server", () => ({
  getLocale: async () => "en",
  getMessages: async () => en,
}));
// The generator itself is tested on its own; here only where it opens.
vi.mock("@/features/qr-editor/load-qr-types", () => ({ loadQrCatalog: async () => undefined }));
vi.mock("@/features/qr-editor/qr-editor", () => ({
  QrEditor: ({ initialType }: { initialType: string }) => <div data-testid="generator">{initialType}</div>,
}));

const { HostedPage } = await import("./hosted-page");

afterEach(cleanup);

describe("HostedPage", () => {
  it("shows the page type's heading, its sample, the sign-up link and its guide as server text", async () => {
    render(await HostedPage({ page: "menu" }));
    const text = en.hostedPages.pages.menu;
    expect(screen.getByRole("heading", { level: 1, name: text.title })).toBeTruthy();
    expect(screen.getByTitle(/menu/i).getAttribute("src")).toContain("/v1/page-types/menu/sample");
    expect(screen.getByRole("link", { name: en.generator.pagePromo.create }).getAttribute("href")).toBe("/app/codes/new");
    // A search phrase, not the bare type name, heads the sample.
    expect(screen.getByRole("heading", { level: 2, name: text.linkLabel })).toBeTruthy();
    expect(screen.getByRole("heading", { name: text.howToTitle })).toBeTruthy();
    expect(screen.getByText(text.a4)).toBeTruthy();
    // The page links to its siblings but not to itself.
    expect(screen.queryByRole("link", { name: text.linkLabel })).toBeNull();
    expect(screen.getByRole("link", { name: en.hostedPages.pages.pdf.linkLabel }).getAttribute("href")).toBe("/pdf-qr-code");
    expect(screen.queryByTestId("generator")).toBeNull(); // a menu has no free static code
    // The title and the sample sit on the type pages' Navy band, the guide below it.
    const band = screen.getByRole("region", { name: text.title });
    expect(band.classList.contains("hero-band")).toBe(true);
    expect(band.contains(screen.getByRole("link", { name: en.generator.pagePromo.create }))).toBe(true);
    expect(band.contains(screen.getByRole("heading", { name: text.howToTitle }))).toBe(false);
  });

  it("tells the PDF page's visitors the free way: a shared file behind a free website code", async () => {
    render(await HostedPage({ page: "pdf" }));
    const text = en.hostedPages.pages.pdf;
    expect(screen.getByText(text.q5)).toBeTruthy();
    expect(screen.getByRole("link", { name: /website QR code/i }).getAttribute("href")).toBe("/url-qr-code");
    const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent ?? "").join("");
    expect(ld).toContain(text.q5);
  });

  it("opens the free social profile generator on the band above the social media page's promo", async () => {
    render(await HostedPage({ page: "social" }));
    const text = en.hostedPages.pages.social;
    const band = screen.getByRole("region", { name: text.title });
    expect(band.classList.contains("hero-band")).toBe(true);
    expect(within(band).getByTestId("generator").textContent).toBe("social");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    // The paid page with all channels is still offered, below the band.
    expect(band.contains(screen.getByRole("link", { name: en.generator.pagePromo.create }))).toBe(false);
  });
});
