// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { en } from "@/i18n/messages/en";
import { HOSTED_PAGES, TYPE_PAGES } from "@/lib/qr/type-pages";
import { HomeFaq, homeJsonLd, HowItWorks, PrintTips, StaticVsDynamic, TypesGrid, WhyProofQR } from "./home-more";

afterEach(cleanup);

describe("home part 2", () => {
  it("lists the three steps in order", () => {
    render(<HowItWorks t={en.home} />);
    const steps = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(steps).toHaveLength(3);
    expect(within(steps[0]).getByRole("heading", { name: en.home.steps.step1Title })).toBeTruthy();
  });

  it("links every per-type page, static codes first, in the visitor's language", () => {
    render(<TypesGrid t={en} locale="fr" />);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(TYPE_PAGES.length + HOSTED_PAGES.length);
    expect(links[0].getAttribute("href")).toBe("/fr/url-qr-code");
    expect(screen.getByRole("link", { name: new RegExp(en.hostedPages.pages.rating.linkLabel) }).getAttribute("href")).toBe("/fr/rating-qr-code");
  });

  it("groups the nineteen questions under three headings", () => {
    render(<HomeFaq t={en.home} />);
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(3);
    expect(document.querySelectorAll("details")).toHaveLength(19);
    expect(screen.getByText(en.home.faq.a19)).toBeTruthy();
  });

  it("gives six reasons, each a heading over its text", () => {
    render(<WhyProofQR t={en.home} />);
    expect(screen.getByRole("heading", { level: 2, name: en.home.why.title })).toBeTruthy();
    const items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(items).toHaveLength(6);
    expect(within(items[0]).getByRole("heading", { level: 3, name: en.home.why.forever.title })).toBeTruthy();
  });

  it("compares static and dynamic codes in a real table, each cell in words", () => {
    render(<StaticVsDynamic t={en.home} />);
    const table = screen.getByRole("table", { name: en.home.compare.title });
    const c = en.home.compare;
    expect(within(table).getAllByRole("columnheader").map((h) => h.textContent)).toEqual([c.staticHead, c.dynamicHead]);
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(5);
    expect(within(rows[0]).getByRole("rowheader").textContent).toBe(c.price.label);
    expect(rows[0].textContent).toContain(c.price.static);
  });

  it("lists the printing tips", () => {
    render(<PrintTips t={en.home} />);
    expect(screen.getByRole("heading", { level: 2, name: en.home.tips.title })).toBeTruthy();
    expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(5);
  });
});

describe("home structured data", () => {
  it("describes the generator as a free web application in the page's language", () => {
    const graph = homeJsonLd("https://proofqr.app", "vi", en.home.title)["@graph"];
    const app = graph.find((n) => n["@type"] === "WebApplication")!;
    expect(app).toMatchObject({
      name: en.home.title,
      url: "https://proofqr.app/vi",
      inLanguage: "vi",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      publisher: { "@id": "https://proofqr.app/#organization" },
    });
    // No ratings: there are none to show (PRODUCT.md, no fabricated evidence).
    expect(JSON.stringify(graph)).not.toMatch(/"(aggregateRating|review)"/);
    expect(graph.map((n) => n["@type"])).toEqual(["Organization", "WebSite", "WebApplication"]);
  });
});
