// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { format } from "@/i18n/config";
import { en } from "@/i18n/messages/en";
import { ApiError, publicApi } from "@/lib/api";
import type { PlanOffer } from "@/lib/api/types";
import { PricingPlans } from "./pricing-plans";

const t = en.pricing;
const limits = (codes: number, scans: number | null, members: number, storage: number, templates: number, api: number) => ({
  codes, scans_per_month: scans, members, storage_bytes: storage, templates, scan_retention_months: 13, api_requests_per_month: api,
});
const plans: PlanOffer[] = [
  { plan: "free", price_month_vnd: null, price_year_vnd: null, limits: limits(1, 10000, 1, 26214400, 3, 0) },
  { plan: "starter", price_month_vnd: 199000, price_year_vnd: 1199000, limits: limits(2, 10000, 1, 536870912, 10, 0) },
  { plan: "advanced", price_month_vnd: null, price_year_vnd: 2999000, limits: limits(50, null, 2, 5368709120, 50, 3000) },
  { plan: "professional", price_month_vnd: null, price_year_vnd: 8999000, limits: limits(250, null, 5, 21474836480, 200, 10000) },
];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const card = (name: string) => screen.getByRole("article", { name });
// The headline price: "≈ " (hidden from assistive tech) then the amount, split over two elements.
const headline = (amount: RegExp) => (_: string, el: Element | null) =>
  el?.tagName === "SPAN" && el.className.includes("text-4xl") && amount.test(el.textContent ?? "");

describe("Pricing (backend PLAN item 63)", () => {
  it("shows the three paid plans from the API, yearly first, with their limits", async () => {
    const get = vi.spyOn(publicApi, "request").mockResolvedValue({ plans });
    render(<PricingPlans t={t} locale="en" />);
    const starter = await screen.findByRole("article", { name: t.names.starter });
    expect(get.mock.calls[0][0]).toBe("/v1/plans");
    expect(screen.getAllByRole("article")).toHaveLength(3);
    // The month's share leads, the yearly charge follows.
    expect(within(starter).getByText(headline(/≈\s₫99,917$/u))).toBeTruthy();
    expect(within(starter).getByText(format(t.billedYearly, { amount: "₫1,199,000" }))).toBeTruthy();
    const advanced = card(t.names.advanced);
    expect(within(advanced).getByText(t.popular)).toBeTruthy();
    expect(within(advanced).getAllByText("50")).toHaveLength(2); // codes and templates
    expect(within(advanced).getAllByText(t.unlimited).length).toBeGreaterThan(0);
    expect(within(card(t.names.professional)).getByText("10,000")).toBeTruthy();
  });

  it("switches the starter plan to monthly; the yearly-only plans say so", async () => {
    vi.spyOn(publicApi, "request").mockResolvedValue({ plans });
    render(<PricingPlans t={t} locale="en" />);
    const starter = await screen.findByRole("article", { name: t.names.starter });
    fireEvent.click(within(starter).getByRole("radio", { name: t.monthly }));
    expect(within(starter).getByText("₫199,000")).toBeTruthy();
    expect(within(card(t.names.advanced)).getByText(t.yearOnly)).toBeTruthy();
  });

  it("leads each card to the plan page with its plan and period chosen, and offers the free plan", async () => {
    vi.spyOn(publicApi, "request").mockResolvedValue({ plans });
    render(<PricingPlans t={t} locale="vi" />);
    await screen.findByRole("article", { name: t.names.starter });
    const ctas = screen.getAllByRole("link", { name: t.cta });
    expect(ctas).toHaveLength(3);
    expect(ctas[0].getAttribute("href")).toBe("/vi/app/account/plan?buy=starter&period=year");
    expect(ctas[1].getAttribute("href")).toBe("/vi/app/account/plan?buy=advanced&period=year");
    fireEvent.click(screen.getByRole("radio", { name: t.monthly }));
    expect(screen.getAllByRole("link", { name: t.cta })[0].getAttribute("href")).toBe("/vi/app/account/plan?buy=starter&period=month");
    expect(screen.getAllByText(t.paymentNote)).toHaveLength(1);
    expect(screen.getByText(format(t.free.text, { codes: "1" }))).toBeTruthy();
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
    // Vietnamese: dots between thousands, the đồng sign after a no-break space.
    expect(within(card(t.names.starter)).getByText(headline(/≈\s99\.917\s₫$/u))).toBeTruthy();
    expect(get).not.toHaveBeenCalled();
  });

  it("leads with the yearly price's month share, and says what yearly saves", () => {
    render(<PricingPlans t={t} locale="en" initialPlans={plans} />);
    const starter = card(t.names.starter);
    expect(within(starter).getByText(headline(/≈\s₫99,917$/u))).toBeTruthy();
    expect(within(card(t.names.advanced)).getByText(format(t.billedYearly, { amount: "₫2,999,000" }))).toBeTruthy();
    fireEvent.click(within(starter).getByRole("radio", { name: t.monthly }));
    // 1 − 1,199,000 / (12 × 199,000) is 49.79%: rounded down.
    const save = within(starter).getByText(format(t.save, { percent: "49" }));
    // On the soft accent background, the plain accent is 4.16:1; the strong one passes 4.5:1.
    expect(save.className).toContain("text-accent-strong");
    fireEvent.click(within(starter).getByRole("radio", { name: t.yearly }));
    expect(within(starter).getByText(format(t.billedYearly, { amount: "₫1,199,000" }))).toBeTruthy();
  });

  it("skips a plan sold for no period, and a list without the free plan", () => {
    const unsold = plans.filter((p) => p.plan !== "free").map((p) => (p.plan === "professional" ? { ...p, price_year_vnd: null } : p));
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
