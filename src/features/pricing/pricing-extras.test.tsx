// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { en } from "@/i18n/messages/en";
import { SALES_EMAIL } from "@/lib/site";
import { EnterpriseBanner, PricingFaq } from "./pricing-extras";

afterEach(cleanup);

describe("pricing extras", () => {
  it("offers Enterprise by email", () => {
    render(<EnterpriseBanner t={en.pricing} />);
    expect(screen.getByRole("heading", { name: en.pricing.enterprise.title })).toBeTruthy();
    expect(screen.getByRole("link", { name: en.pricing.enterprise.cta }).getAttribute("href")).toBe(`mailto:${SALES_EMAIL}`);
  });

  it("lists the billing questions with their answers in the HTML", () => {
    render(<PricingFaq t={en.pricing} />);
    expect(screen.getByRole("heading", { name: en.pricing.faq.title })).toBeTruthy();
    expect(document.querySelectorAll("details")).toHaveLength(7);
    for (const a of [en.pricing.faq.a2, en.pricing.faq.a4, en.pricing.faq.a5, en.pricing.faq.a6]) expect(screen.getByText(a)).toBeTruthy();
  });
});
