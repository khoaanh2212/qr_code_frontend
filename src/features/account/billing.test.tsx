// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { format } from "@/i18n/config";
import { en } from "@/i18n/messages/en";
import { ApiError, publicApi, sessionApi } from "@/lib/api";
import type { PlanOffer, Subscription, WorkspaceDetail, WorkspaceRole } from "@/lib/api/types";
import { PlanUsageView } from "./plan-usage";

let search = "";
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(search), usePathname: () => "/vi/app/account/plan" }));

const t = en.account.plan;
const c = t.checkout;
const limits = { codes: 50, scans_per_month: null, members: 2, storage_bytes: 1, templates: 50, scan_retention_months: 13, api_requests_per_month: 0 };
const plans: PlanOffer[] = [
  { plan: "free", price_month_usd_cents: null, price_year_usd_cents: null, limits },
  { plan: "starter", price_month_usd_cents: 500, price_year_usd_cents: 5000, limits },
  { plan: "advanced", price_month_usd_cents: 1000, price_year_usd_cents: null, limits },
];
const live: Subscription = { plan: "advanced", period: "year", status: "active", current_period_end: "2027-01-15T00:00:00Z", cancel_at_period_end: false };

function workspace(role: WorkspaceRole = "owner", subscription: Subscription | null = null): { workspace: WorkspaceDetail } {
  return {
    workspace: {
      id: "w1", name: "", plan: subscription ? subscription.plan : "free", personal: true, role, created_at: "2026-11-01T00:00:00Z",
      limits, usage: { codes: 1, storage_bytes: 0, templates: 0, members: 1, scans_this_month: 0 }, subscription,
    },
  };
}

type Init = { method?: string; body?: unknown };
function mockApi(post: (path: string, init: Init) => Promise<unknown>, ws = workspace()) {
  vi.spyOn(publicApi, "request").mockResolvedValue({ plans });
  return vi.spyOn(sessionApi, "request").mockImplementation(((path: string, init: Init = {}) =>
    init.method === "POST" ? post(path, init) : Promise.resolve(ws)) as never);
}

let assign: ReturnType<typeof vi.fn>;
const view = (locale: "en" | "vi" = "en") => render(<PlanUsageView t={t} locale={locale} workspaceId="w1" />);

beforeEach(() => {
  search = "";
  assign = vi.fn();
  vi.stubGlobal("location", { pathname: "/app/account/plan", search: "", assign });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Checkout confirmation (backend PLAN item 69b)", () => {
  it("shows the plan, price, period and the rules before anything is charged, then posts and goes to Polar", async () => {
    search = "buy=starter&period=year";
    const api = mockApi(async () => ({ url: "https://sandbox.polar.sh/checkout/abc" }));
    view();
    const panel = await screen.findByRole("region", { name: c.title });
    expect(panel.textContent).toContain(t.names.starter);
    expect(panel.textContent).toContain(format(c.priceYear, { price: "$50" }));
    for (const line of [t.rules.renewYear, t.rules.upgrade, t.rules.downgrade, t.rules.cancel, t.rules.limits, t.rules.polar]) {
      expect(panel.textContent).toContain(line);
    }
    expect(assign).not.toHaveBeenCalled();
    const pay = screen.getByRole("button", { name: c.pay });
    fireEvent.click(pay);
    fireEvent.click(pay); // a second click never sends a second checkout
    await vi.waitFor(() => expect(assign).toHaveBeenCalledWith("https://sandbox.polar.sh/checkout/abc"));
    const posts = api.mock.calls.filter(([, init]) => (init as Init | undefined)?.method === "POST");
    expect(posts).toEqual([["/v1/workspaces/w1/checkout", { method: "POST", body: { plan: "starter", period: "year", locale: "en" } }]]);
  });

  it("says a monthly plan renews each month, and sends the page's language", async () => {
    search = "buy=advanced&period=month";
    const api = mockApi(async () => ({ url: "https://polar.sh/checkout/x" }));
    view("vi");
    const panel = await screen.findByRole("region", { name: c.title });
    expect(panel.textContent).toContain(t.rules.renewMonth);
    fireEvent.click(screen.getByRole("button", { name: c.pay }));
    await vi.waitFor(() => expect(assign).toHaveBeenCalled());
    expect(api.mock.calls.find(([, init]) => (init as Init | undefined)?.method === "POST")?.[1]).toEqual({
      method: "POST", body: { plan: "advanced", period: "month", locale: "vi" },
    });
  });

  it("never sends the buyer to a URL that is not Polar's", async () => {
    search = "buy=starter&period=month";
    mockApi(async () => ({ url: "https://evil.example/checkout" }));
    view();
    fireEvent.click(await screen.findByRole("button", { name: c.pay }));
    expect(await screen.findByText(c.failed)).toBeTruthy();
    expect(assign).not.toHaveBeenCalled();
  });

  it("shows nothing to buy for a plan or period that is not sold", async () => {
    search = "buy=advanced&period=year";
    mockApi(async () => ({}));
    view();
    await screen.findByText(format(t.current, { plan: t.names.free }));
    await act(async () => {});
    expect(screen.queryByRole("region", { name: c.title })).toBeNull();
  });

  it("says so when the price cannot be read, and still offers Cancel", async () => {
    search = "buy=starter&period=month";
    mockApi(async () => ({}));
    vi.mocked(publicApi.request).mockRejectedValue(new ApiError(500, "internal", "x"));
    view();
    expect((await screen.findByRole("alert")).textContent).toBe(c.failed);
    expect(screen.getByRole("button", { name: c.cancel })).toBeTruthy();
    expect(screen.queryByRole("button", { name: c.pay })).toBeNull();
  });

  it("cancels by dropping the query from the address", async () => {
    search = "buy=starter&period=month";
    mockApi(async () => ({}));
    const replace = vi.spyOn(window.history, "replaceState").mockImplementation(() => {});
    view();
    fireEvent.click(await screen.findByRole("button", { name: c.cancel }));
    expect(replace).toHaveBeenCalledWith(null, "", "/app/account/plan");
  });

  it.each([
    [409, "subscription_exists", c.exists],
    [503, "billing_unavailable", c.unavailable],
    [403, "forbidden", c.notAdmin],
    [404, "not_found", c.notAdmin],
    [429, "rate_limited", c.tooMany],
    [500, "internal", c.failed],
  ])("explains a %d in place", async (status, code, text) => {
    search = "buy=starter&period=month";
    mockApi(async () => Promise.reject(new ApiError(status, code, "x")));
    view();
    fireEvent.click(await screen.findByRole("button", { name: c.pay }));
    expect((await screen.findByRole("alert")).textContent).toBe(text);
    expect(assign).not.toHaveBeenCalled();
    // The button is usable again.
    expect(screen.getByRole("button", { name: c.pay }).getAttribute("aria-disabled")).toBeNull();
  });

  it("offers no purchase to editors and viewers", async () => {
    search = "buy=starter&period=month";
    mockApi(async () => ({}), workspace("editor"));
    view();
    expect(await screen.findByText(c.notAdmin)).toBeTruthy();
    expect(screen.queryByRole("button", { name: c.pay })).toBeNull();
  });

  it("offers no second purchase while a subscription is live", async () => {
    search = "buy=starter&period=month";
    mockApi(async () => ({}), workspace("admin", live));
    view();
    expect(await screen.findByText(c.exists)).toBeTruthy();
    expect(screen.queryByRole("button", { name: c.pay })).toBeNull();
  });
});

describe("Subscription (backend PLAN item 69b)", () => {
  const s = t.subscription;

  it("shows the plan, period, status and renewal date, and opens the Polar portal", async () => {
    const api = mockApi(async () => ({ url: "https://polar.sh/acme/portal?token=t" }), workspace("owner", live));
    view();
    const region = await screen.findByRole("region", { name: s.title });
    expect(region.textContent).toContain(t.names.advanced);
    expect(region.textContent).toContain(s.periods.year);
    expect(region.textContent).toContain(s.statuses.active);
    expect(region.textContent).toContain(format(s.renews, { date: "January 15, 2027" }));
    fireEvent.click(screen.getByRole("button", { name: s.manage }));
    await vi.waitFor(() => expect(assign).toHaveBeenCalledWith("https://polar.sh/acme/portal?token=t"));
    expect(api).toHaveBeenCalledWith("/v1/workspaces/w1/billing-portal", { method: "POST" });
  });

  it("says when a cancelled plan ends", async () => {
    mockApi(async () => ({}), workspace("owner", { ...live, cancel_at_period_end: true }));
    view();
    expect(await screen.findByText(format(s.ends, { date: "January 15, 2027" }))).toBeTruthy();
  });

  it("hides the manage button from editors and viewers", async () => {
    mockApi(async () => ({}), workspace("viewer", live));
    view();
    await screen.findByRole("region", { name: s.title });
    expect(screen.queryByRole("button", { name: s.manage })).toBeNull();
  });

  it("sends a signed-out buyer to log in", async () => {
    search = "buy=starter&period=month";
    mockApi(async () => Promise.reject(new ApiError(401, "unauthorized", "x")));
    const replace = vi.fn();
    vi.stubGlobal("location", { pathname: "/app/account/plan", search: "?buy=starter&period=month", assign, replace });
    view();
    fireEvent.click(await screen.findByRole("button", { name: c.pay }));
    await vi.waitFor(() => expect(replace).toHaveBeenCalled());
    expect(assign).not.toHaveBeenCalled();
  });

  it("explains a portal error in place", async () => {
    mockApi(async () => Promise.reject(new ApiError(503, "billing_unavailable", "x")), workspace("owner", live));
    view();
    fireEvent.click(await screen.findByRole("button", { name: s.manage }));
    expect((await screen.findByRole("alert")).textContent).toBe(c.unavailable);
  });
});

describe("Back from Polar (?checkout=done)", () => {
  it("thanks the buyer and reads the workspace again until the subscription arrives", async () => {
    vi.useFakeTimers();
    search = "checkout=done";
    const replace = vi.spyOn(window.history, "replaceState").mockImplementation(() => {});
    let ws = workspace();
    vi.spyOn(publicApi, "request").mockResolvedValue({ plans });
    const get = vi.spyOn(sessionApi, "request").mockImplementation((() => Promise.resolve(ws)) as never);
    view();
    await act(async () => {});
    expect(screen.getByText(c.done)).toBeTruthy();
    expect(get).toHaveBeenCalledTimes(1);
    await act(async () => vi.advanceTimersByTimeAsync(2000));
    expect(get).toHaveBeenCalledTimes(2);
    ws = workspace("owner", live);
    await act(async () => vi.advanceTimersByTimeAsync(2000));
    expect(get).toHaveBeenCalledTimes(3);
    expect(screen.queryByText(c.done)).toBeNull();
    expect(screen.getByRole("region", { name: t.subscription.title })).toBeTruthy();
    expect(replace).toHaveBeenCalledWith(null, "", "/app/account/plan");
    await act(async () => vi.advanceTimersByTimeAsync(10000));
    expect(get).toHaveBeenCalledTimes(3);
  });

  it("stops asking after about 20 seconds", async () => {
    vi.useFakeTimers();
    search = "checkout=done";
    vi.spyOn(publicApi, "request").mockResolvedValue({ plans });
    const get = vi.spyOn(sessionApi, "request").mockResolvedValue(workspace());
    view();
    // One step at a time: React runs the effect that sets the next timer after each act.
    for (let i = 0; i < 30; i++) await act(async () => vi.advanceTimersByTimeAsync(2000));
    expect(get).toHaveBeenCalledTimes(11); // the first read and ten more, two seconds apart
    // No false "thanks, updating": the buyer learns it takes longer and what to do.
    expect(screen.queryByText(c.done)).toBeNull();
    expect(screen.getByRole("status").textContent).toBe(c.late);
  });

  it("keeps the page when one of the reads fails", async () => {
    vi.useFakeTimers();
    search = "checkout=done";
    vi.spyOn(publicApi, "request").mockResolvedValue({ plans });
    vi.spyOn(sessionApi, "request").mockResolvedValueOnce(workspace()).mockRejectedValueOnce(new ApiError(500, "internal", "x")).mockResolvedValue(workspace());
    view();
    await act(async () => {});
    await act(async () => vi.advanceTimersByTimeAsync(2000));
    expect(screen.getByText(c.done)).toBeTruthy();
    expect(screen.queryByText(t.loadError)).toBeNull();
  });
});
