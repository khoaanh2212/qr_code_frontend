// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { format } from "@/i18n/config";
import { en } from "@/i18n/messages/en";
import { ApiError, publicApi } from "@/lib/api";
import type { PlanOffer } from "@/lib/api/types";
import { SIGNED_IN_KEY } from "@/lib/session-hint";
import { PricingPlans } from "./pricing-plans";

const t = en.pricing;
const limits = (codes: number, scans: number | null, members: number, storage: number, templates: number, api: number) => ({
  codes, scans_per_month: scans, members, storage_bytes: storage, templates, scan_retention_months: 13, api_requests_per_month: api,
});
const plans: PlanOffer[] = [
  { plan: "free", price_month_usd_cents: null, price_year_usd_cents: null, limits: limits(1, 10000, 1, 26214400, 3, 0) },
  { plan: "starter", price_month_usd_cents: 500, price_year_usd_cents: 5000, limits: limits(2, 10000, 1, 536870912, 10, 0) },
  { plan: "advanced", price_month_usd_cents: 1000, price_year_usd_cents: 10000, limits: limits(50, null, 2, 5368709120, 50, 3000) },
  { plan: "professional", price_month_usd_cents: 3000, price_year_usd_cents: null, limits: limits(250, null, 5, 21474836480, 200, 10000) },
];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear(); // the signed-in hint must not reach other tests
});

const card = (name: string) => screen.getByRole("article", { name });
// The headline price, in its own element.
const headline = (amount: RegExp) => (_: string, el: Element | null) =>
  el?.tagName === "SPAN" && el.className.includes("text-4xl") && amount.test(el.textContent ?? "");

describe("Pricing (USD, backend PLAN item 69)", () => {
  it("shows the three paid plans from the API with their monthly price in dollars and their limits", async () => {
    const get = vi.spyOn(publicApi, "request").mockResolvedValue({ plans });
    render(<PricingPlans t={t} locale="en" />);
    const starter = await screen.findByRole("article", { name: t.names.starter });
    expect(get.mock.calls[0][0]).toBe("/v1/plans");
    expect(screen.getAllByRole("article")).toHaveLength(3);
    expect(within(starter).getByText(headline(/^\$5$/u))).toBeTruthy();
    expect(within(card(t.names.professional)).getByText(headline(/^\$30$/u))).toBeTruthy();
    const advanced = card(t.names.advanced);
    expect(within(advanced).getByText(t.popular)).toBeTruthy();
    expect(within(advanced).getAllByText("50")).toHaveLength(2); // codes and templates
    expect(within(advanced).getAllByText(t.unlimited).length).toBeGreaterThan(0);
    expect(within(card(t.names.professional)).getByText("10,000")).toBeTruthy();
    // Professional has no yearly price: no period to choose on its card.
    expect(within(card(t.names.professional)).queryByRole("radio")).toBeNull();
    expect(within(starter).getAllByRole("radio")).toHaveLength(2);
  });

  it("offers no sign-up in the free plan's section to a browser that is signed in", async () => {
    localStorage.setItem(SIGNED_IN_KEY, "1");
    vi.spyOn(publicApi, "request").mockResolvedValue({ plans });
    render(<PricingPlans t={t} locale="en" />);
    expect(await screen.findByRole("heading", { name: t.free.title })).toBeTruthy();
    expect(screen.queryByRole("link", { name: t.free.cta })).toBeNull();
  });

  it("leads each card to the plan page with the plan and the monthly period, and offers the free plan", async () => {
    vi.spyOn(publicApi, "request").mockResolvedValue({ plans });
    render(<PricingPlans t={t} locale="vi" />);
    await screen.findByRole("article", { name: t.names.starter });
    const ctas = screen.getAllByRole("link", { name: t.cta });
    expect(ctas.map((a) => a.getAttribute("href"))).toEqual([
      "/vi/app/account/plan?buy=starter&period=month",
      "/vi/app/account/plan?buy=advanced&period=month",
      "/vi/app/account/plan?buy=professional&period=month",
    ]);
    expect(screen.getAllByText(t.paymentNote)).toHaveLength(1);
    // Free stores nothing: the text promises no dynamic code, so it has no count to fill in.
    expect(screen.getByText(t.free.text)).toBeTruthy();
    expect(t.free.text).not.toContain("{codes}");
  });

  it("switches a card to the yearly price, its saving and a yearly link", () => {
    render(<PricingPlans t={t} locale="en" initialPlans={plans} />);
    const starter = card(t.names.starter);
    const group = within(starter).getByRole("group", { name: t.group });
    expect(within(group).getByRole("radio", { name: t.monthly })).toHaveProperty("checked", true);
    fireEvent.click(within(group).getByRole("radio", { name: t.yearly }));
    expect(within(starter).getByText(headline(/^\$50$/u))).toBeTruthy();
    expect(within(starter).getByText(t.perYear)).toBeTruthy();
    expect(within(starter).getByText(t.billedYearly)).toBeTruthy();
    // 12 x $5 = $60 against $50: 16.6%, floored, never overstated.
    expect(within(starter).getByText(format(t.save, { percent: "16" }))).toBeTruthy();
    expect(within(starter).getByRole("link", { name: t.cta }).getAttribute("href")).toBe("/app/account/plan?buy=starter&period=year");
    // The other cards keep their own period.
    expect(within(card(t.names.advanced)).getByRole("link", { name: t.cta }).getAttribute("href")).toBe("/app/account/plan?buy=advanced&period=month");
  });

  it("shows a plan sold by the year only with its yearly price and no switch", () => {
    const yearOnly = plans.map((p) => (p.plan === "starter" ? { ...p, price_month_usd_cents: null } : p));
    render(<PricingPlans t={t} locale="en" initialPlans={yearOnly} />);
    const starter = card(t.names.starter);
    expect(within(starter).queryByRole("radio")).toBeNull();
    expect(within(starter).getByText(headline(/^\$50$/u))).toBeTruthy();
    expect(within(starter).getByRole("link", { name: t.cta }).getAttribute("href")).toBe("/app/account/plan?buy=starter&period=year");
  });

  it("offers a retry when the plans cannot be loaded", async () => {
    const get = vi.spyOn(publicApi, "request").mockRejectedValueOnce(new ApiError(500, "internal", "x")).mockResolvedValue({ plans });
    render(<PricingPlans t={t} locale="en" />);
    fireEvent.click(await screen.findByRole("button", { name: t.retry }));
    expect(await screen.findByRole("article", { name: t.names.starter })).toBeTruthy();
    expect(get).toHaveBeenCalledTimes(2);
  });

  it("uses the plans the server rendered without asking the API again", () => {
    const get = vi.spyOn(publicApi, "request");
    render(<PricingPlans t={t} locale="vi" initialPlans={plans} />);
    // Vietnamese writes the dollar amount its own way ("5 US$").
    expect(within(card(t.names.starter)).getByText(headline(/^5\sUS\$$/u))).toBeTruthy();
    expect(get).not.toHaveBeenCalled();
  });

  it("shows cents only when a price has them", () => {
    const odd = plans.map((p) => (p.plan === "starter" ? { ...p, price_month_usd_cents: 499 } : p));
    render(<PricingPlans t={t} locale="en" initialPlans={odd} />);
    expect(within(card(t.names.starter)).getByText(headline(/^\$4\.99$/u))).toBeTruthy();
  });

  it("shows no card for a missing or malformed price (an older API), never $NaN", () => {
    const old = plans.map((p) =>
      p.plan === "starter"
        ? ({ ...p, price_month_usd_cents: undefined, price_year_usd_cents: undefined } as unknown as PlanOffer)
        : p.plan === "advanced"
          ? ({ ...p, price_month_usd_cents: "1000", price_year_usd_cents: Number.NaN } as unknown as PlanOffer)
          : p,
    );
    render(<PricingPlans t={t} locale="en" initialPlans={old} />);
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.queryByText(/NaN/)).toBeNull();
  });

  it("skips a plan without a price, and a list without the free plan", () => {
    const unsold = plans.filter((p) => p.plan !== "free").map((p) => (p.plan === "professional" ? { ...p, price_month_usd_cents: null, price_year_usd_cents: null } : p));
    render(<PricingPlans t={t} locale="en" initialPlans={unsold} />);
    expect(screen.getAllByRole("article")).toHaveLength(2);
    expect(screen.queryByRole("heading", { name: t.free.title })).toBeNull();
  });

  it("treats a malformed answer as an error, not a crash", async () => {
    vi.spyOn(publicApi, "request").mockResolvedValue({ plans: "nope" });
    render(<PricingPlans t={t} locale="en" />);
    expect(await screen.findByRole("button", { name: t.retry })).toBeTruthy();
  });

  it("keeps focus on the retry button while it retries", async () => {
    let finish: (v: unknown) => void = () => undefined;
    vi.spyOn(publicApi, "request")
      .mockRejectedValueOnce(new ApiError(500, "internal", "x"))
      .mockImplementationOnce(() => new Promise((r) => (finish = r)));
    render(<PricingPlans t={t} locale="en" />);
    const retry = await screen.findByRole("button", { name: t.retry });
    retry.focus();
    fireEvent.click(retry);
    const busy = screen.getByRole("button", { name: t.loading });
    expect(busy.getAttribute("aria-disabled")).toBe("true");
    expect(document.activeElement).toBe(busy);
    finish({ plans });
    expect(await screen.findByRole("article", { name: t.names.starter })).toBeTruthy();
  });
});
