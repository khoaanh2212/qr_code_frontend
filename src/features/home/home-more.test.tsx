// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { en } from "@/i18n/messages/en";
import { HOSTED_PAGES, TYPE_PAGES } from "@/lib/qr/type-pages";
import { HomeFaq, HowItWorks, TypesGrid } from "./home-more";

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

  it("groups the twelve questions under three headings", () => {
    render(<HomeFaq t={en.home} />);
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(3);
    expect(document.querySelectorAll("details")).toHaveLength(12);
    expect(screen.getByText(en.home.faq.a12)).toBeTruthy();
  });
});
