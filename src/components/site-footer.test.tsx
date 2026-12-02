// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { en } from "@/i18n/messages/en";
import { vi } from "@/i18n/messages/vi";
import { SiteFooter } from "./site-footer";

afterEach(cleanup);

describe("SiteFooter", () => {
  it("groups the links under titled columns, localized to the page's language", () => {
    render(<SiteFooter locale="vi" t={vi} />);
    const footer = screen.getByRole("contentinfo");
    for (const heading of [vi.home.types.staticTitle, vi.home.types.hostedTitle, vi.useCasePages.title, vi.footer.product, vi.footer.legal]) {
      expect(within(footer).getByRole("heading", { name: heading, level: 2 })).toBeTruthy();
    }
    const href = (name: string) => within(footer).getByRole("link", { name }).getAttribute("href");
    expect(href(vi.nav.pricing)).toBe("/vi/pricing");
    expect(href(vi.barcode.linkLabel)).toBe("/vi/barcode-generator");
    expect(href(vi.footer.reportAbuse)).toBe("/vi/report");
    expect(href(vi.legal.privacyTitle)).toBe("/vi/privacy");
    expect(href(vi.legal.termsTitle)).toBe("/vi/terms");
    expect(href(vi.typePages.pages.wifi.linkLabel)).toBe("/vi/wifi-qr-code");
    // Every page links the industry pages: internal links are how crawlers find and weigh them.
    expect(href(vi.useCasePages.pages.restaurants.linkLabel)).toBe("/vi/qr-codes-for-restaurants");
    expect(href(vi.useCasePages.pages.retail.linkLabel)).toBe("/vi/qr-codes-for-retail");
    expect(href(vi.useCasePages.pages.realEstate.linkLabel)).toBe("/vi/qr-codes-for-real-estate");
  });

  it("keeps every type link, the promise and the trademark notice", () => {
    render(<SiteFooter locale="en" t={en} />);
    const types = screen.getByRole("navigation", { name: en.typePages.allTypes });
    expect(within(types).getAllByRole("link")).toHaveLength(21);
    // Split in two short lists after the reference footer, static codes first.
    const lists = within(types).getAllByRole("list");
    expect(lists.map((l) => within(l).getAllByRole("link").length)).toEqual([7, 14]);
    expect(within(lists[0]).getByRole("link", { name: en.typePages.pages.url.linkLabel })).toBeTruthy();
    expect(within(lists[1]).getByRole("link", { name: en.hostedPages.pages.pdf.linkLabel })).toBeTruthy();
    expect(screen.getByText(en.footer.staticForever)).toBeTruthy();
    expect(screen.getByText(en.legal.trademark)).toBeTruthy();
  });
});
