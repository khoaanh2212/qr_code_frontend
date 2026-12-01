// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { en } from "@/i18n/messages/en";

vi.mock("@/i18n/server", () => ({
  getLocale: async () => "en",
  getMessages: async () => en,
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
  });
});
