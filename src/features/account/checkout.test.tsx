// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { format } from "@/i18n/config";
import { en } from "@/i18n/messages/en";
import { ApiError, publicApi, sessionApi } from "@/lib/api";
import type { Order, PlanOffer } from "@/lib/api/types";
import { Checkout, safeCheckoutUrl } from "./checkout";

let search = "";
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(search), usePathname: () => "/en/app/account/plan" }));

const t = en.account.billing;
const names = en.account.plan.names;
const limits = { codes: 50, scans_per_month: null, members: 2, storage_bytes: 1, templates: 50, scan_retention_months: 13, api_requests_per_month: 0 };
const plans: PlanOffer[] = [
  { plan: "free", price_month_vnd: null, price_year_vnd: null, limits },
  { plan: "starter", price_month_vnd: 199000, price_year_vnd: 1199000, limits },
  { plan: "advanced", price_month_vnd: null, price_year_vnd: 2999000, limits },
  { plan: "professional", price_month_vnd: null, price_year_vnd: 8999000, limits },
];

function order(over: Partial<Order> = {}): Order {
  return {
    id: "o1", order_code: 100001, plan: "advanced", period: "year", amount_vnd: 2999000, status: "pending",
    checkout_url: "https://pay.payos.vn/web/abc", qr_code: "000201010212", created_at: "2026-11-29T10:00:00Z",
    expires_at: "2099-01-01T00:00:00Z", paid_at: null, ...over,
  };
}

type Handler = (path: string, init?: { method?: string; body?: unknown }) => Promise<unknown>;
const isPost = (init?: { method?: string }) => init?.method === "POST";

function mockApi(session: Handler) {
  vi.spyOn(publicApi, "request").mockResolvedValue({ plans });
  vi.spyOn(publicApi, "requestBlob").mockResolvedValue(new Blob(["png"], { type: "image/png" }));
  return vi.spyOn(sessionApi, "request").mockImplementation(((path: string, init?: { method?: string; body?: unknown }) => session(path, init)) as never);
}

function view(over: Partial<Parameters<typeof Checkout>[0]> = {}) {
  return render(<Checkout t={t} names={names} locale="en" workspaceId="w1" currentPlan="free" subscription={null} onPaid={() => {}} {...over} />);
}

beforeEach(() => {
  search = "";
  URL.createObjectURL = vi.fn(() => "blob:qr");
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Checkout (backend PLAN items 62, 63)", () => {
  it("preselects the plan and period the pricing page sent, and creates the order", async () => {
    search = "buy=starter&period=month";
    const api = mockApi(async (path, init) => (init?.method === "POST" ? { order: order({ plan: "starter", period: "month", amount_vnd: 199000 }) } : { orders: [] }));
    view();
    const plan = (await screen.findByLabelText(t.plan)) as HTMLSelectElement;
    expect(plan.value).toBe("starter");
    expect((screen.getByRole("radio", { name: t.month }) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: t.pay }));
    expect(await screen.findByRole("img", { name: t.qrAlt })).toBeTruthy();
    const post = api.mock.calls.find((c) => (c[1] as { method?: string } | undefined)?.method === "POST");
    expect(post?.[0]).toBe("/v1/workspaces/w1/orders");
    expect((post?.[1] as { body: unknown }).body).toEqual({ plan: "starter", period: "month", locale: "en" });
    expect(publicApi.requestBlob).toHaveBeenCalledWith(
      "/v1/qr/render",
      expect.objectContaining({ method: "POST", body: expect.objectContaining({ type: "text", data: { text: "000201010212" } }) }),
    );
    expect(screen.getByRole("link", { name: t.openPayOS }).getAttribute("href")).toBe("https://pay.payos.vn/web/abc");
  });

  it("offers only the periods a plan is sold for", async () => {
    search = "buy=advanced&period=month";
    mockApi(async () => ({ orders: [] }));
    view();
    await screen.findByLabelText(t.plan);
    expect(screen.queryByRole("radio", { name: t.month })).toBeNull();
    expect(screen.getByText(new RegExp(t.yearOnly))).toBeTruthy();
  });

  it.each([
    [new ApiError(503, "billing_unavailable", "x"), t.unavailable],
    [new ApiError(409, "plan_change_unavailable", "x"), t.planChange],
    [new ApiError(409, "too_many_open_orders", "x"), t.tooMany],
    [new ApiError(403, "forbidden", "x"), t.notAdmin],
    [new ApiError(500, "internal", "x"), t.failed],
  ])("explains a refused order (%s)", async (err, message) => {
    mockApi(async (_path, init) => {
      if (init?.method === "POST") throw err;
      return { orders: [] };
    });
    view();
    fireEvent.click(await screen.findByRole("button", { name: t.pay }));
    expect((await screen.findByText(message)).closest("[role=alert]")).toBeTruthy();
  });

  it("watches the order until it is paid, then stops checking", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let paid = false;
    const onPaid = vi.fn();
    const api = mockApi(async (_path, init) => {
      if (isPost(init)) return { order: order() };
      return { orders: [paid ? order({ status: "paid", paid_at: "2026-11-29T10:05:00Z" }) : order()] };
    });
    view({ onPaid });
    fireEvent.click(await screen.findByRole("button", { name: t.pay }));
    await screen.findByText(t.waiting);
    // One order at a time: no second Pay while a code is open.
    expect(screen.queryByRole("button", { name: t.pay })).toBeNull();
    paid = true;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5500);
    });
    expect(onPaid).toHaveBeenCalledTimes(1);
    // The old subscription would state a wrong date: no date until the workspace is read again.
    expect(screen.getByText(t.paidShort)).toBeTruthy();
    expect(screen.queryByRole("img", { name: t.qrAlt })).toBeNull();
    const calls = api.mock.calls.length;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20000);
    });
    expect(api.mock.calls.length).toBe(calls);
  });

  it("states the new paid-until date once the workspace has been read again", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mockApi(async (_path, init) => (isPost(init) ? { order: order() } : { orders: [order({ status: "paid", paid_at: "2026-11-29T10:05:00Z" })] }));
    const before = { plan: "advanced", paid_until: "2027-01-01T00:00:00Z" };
    const { rerender } = view({ currentPlan: "advanced", subscription: before });
    fireEvent.click(await screen.findByRole("button", { name: t.pay }));
    await screen.findByText(t.waiting);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5500);
    });
    expect(screen.getByText(t.paidShort)).toBeTruthy();
    rerender(
      <Checkout t={t} names={names} locale="en" workspaceId="w1" currentPlan="advanced" subscription={{ plan: "advanced", paid_until: "2028-01-01T00:00:00Z" }} onPaid={() => {}} />,
    );
    expect(screen.getByText(format(t.paid, { plan: names.advanced, date: "January 1, 2028" }))).toBeTruthy();
  });

  it.each([
    ["needs_review", t.review],
    ["cancelled", t.cancelled],
    ["failed", t.orderFailed],
  ] as const)("reports an order that ends as %s", async (status, message) => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mockApi(async (_path, init) => (isPost(init) ? { order: order() } : { orders: [order({ status })] }));
    view();
    fireEvent.click(await screen.findByRole("button", { name: t.pay }));
    await screen.findByText(t.waiting);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5500);
    });
    expect(screen.getByText(message)).toBeTruthy();
    expect(screen.queryByText(t.waiting)).toBeNull();
  });

  it("keeps an order open through a failed check, and checks once more when it expires", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let fail = true;
    let paid = false;
    const soon = new Date(Date.now() + 12000).toISOString();
    mockApi(async (_path, init) => {
      if (isPost(init)) return { order: order({ expires_at: soon }) };
      if (fail) throw new ApiError(500, "internal", "x");
      return { orders: [order({ expires_at: soon, ...(paid ? { status: "paid", paid_at: soon } : {}) })] };
    });
    view();
    fireEvent.click(await screen.findByRole("button", { name: t.pay }));
    await screen.findByText(t.waiting);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5500);
    });
    expect(screen.getByText(t.waiting)).toBeTruthy();
    fail = false;
    paid = true;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(7000);
    });
    expect(screen.getByText(t.paidShort)).toBeTruthy();
  });

  it("says when the payment code has expired", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const soon = new Date(Date.now() + 3000).toISOString();
    mockApi(async (_path, init) => (isPost(init) ? { order: order({ expires_at: soon }) } : { orders: [order({ expires_at: soon })] }));
    view();
    fireEvent.click(await screen.findByRole("button", { name: t.pay }));
    await screen.findByText(t.waiting);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3500);
    });
    expect(screen.getByText(t.expired)).toBeTruthy();
    expect(screen.queryByRole("img", { name: t.qrAlt })).toBeNull();
    expect(screen.getByRole("button", { name: t.pay })).toBeTruthy();
  });

  it("frees the drawn code when it leaves the page", async () => {
    mockApi(async (_path, init) => (isPost(init) ? { order: order() } : { orders: [] }));
    const { unmount } = view();
    fireEvent.click(await screen.findByRole("button", { name: t.pay }));
    await screen.findByRole("img", { name: t.qrAlt });
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:qr");
  });

  it("points to the payOS page when the code cannot be drawn", async () => {
    mockApi(async (_path, init) => (isPost(init) ? { order: order() } : { orders: [] }));
    vi.mocked(publicApi.requestBlob).mockRejectedValue(new ApiError(500, "internal", "x"));
    view();
    fireEvent.click(await screen.findByRole("button", { name: t.pay }));
    expect((await screen.findByText(t.qrFailed)).closest("[role=alert]")).toBeTruthy();
    expect(screen.getByRole("link", { name: t.openPayOS }).getAttribute("target")).toBe("_blank");
  });

  it("lets the buyer choose another plan while a code is open", async () => {
    mockApi(async (_path, init) => (isPost(init) ? { order: order() } : { orders: [] }));
    view();
    fireEvent.click(await screen.findByRole("button", { name: t.pay }));
    fireEvent.click(await screen.findByRole("button", { name: t.startOver }));
    expect(screen.getByRole("button", { name: t.pay })).toBeTruthy();
    expect(screen.queryByText(t.waiting)).toBeNull();
  });

  it("back from payOS: watches the pending order again", async () => {
    search = "payment=done&order=100001";
    mockApi(async () => ({ orders: [order()] }));
    view();
    expect(await screen.findByText(t.waiting)).toBeTruthy();
  });

  it("back from payOS: reports a paid order and reads the workspace again", async () => {
    search = "payment=done&order=100001";
    const onPaid = vi.fn();
    mockApi(async () => ({ orders: [order({ status: "paid", paid_at: "2026-11-29T10:05:00Z" })] }));
    view({ onPaid });
    expect(await screen.findByText(t.paidShort)).toBeTruthy();
    expect(onPaid).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(t.returned)).toBeNull();
  });

  it("back from payOS: thanks the buyer while the order is not listed yet, and says a cancelled payment was cancelled", async () => {
    search = "payment=done&order=100001";
    mockApi(async () => new Promise(() => {}));
    view();
    expect(await screen.findByText(t.returned)).toBeTruthy();
    cleanup();
    search = "payment=cancelled";
    mockApi(async () => ({ orders: [] }));
    view();
    expect(await screen.findByText(t.cancelled)).toBeTruthy();
  });

  it("leaves out orders and plans it cannot read", async () => {
    mockApi(async () => ({ orders: [{ id: "x" }, order({ created_at: "garbage" }), order({ id: "ok", order_code: 100009 })] }));
    view();
    const table = await screen.findByRole("table", { name: t.historyTitle });
    expect(within(table).getAllByRole("row")).toHaveLength(2);
  });

  it("lists past payments with their status", async () => {
    mockApi(async () => ({ orders: [order({ status: "paid", paid_at: "2026-11-29T10:05:00Z" }), order({ id: "o2", order_code: 100002, status: "cancelled" })] }));
    view();
    const table = await screen.findByRole("table", { name: t.historyTitle });
    expect(within(table).getByText(t.statuses.paid)).toBeTruthy();
    expect(within(table).getByText(t.statuses.cancelled)).toBeTruthy();
    expect(within(table).getByText("100002")).toBeTruthy();
  });

  it("says until when the paid plan runs", async () => {
    mockApi(async () => ({ orders: [] }));
    view({ currentPlan: "advanced", subscription: { plan: "advanced", paid_until: "2027-11-29T10:00:00Z" } });
    expect(await screen.findByText(format(t.paidUntil, { date: "November 29, 2027" }))).toBeTruthy();
  });
});

describe("safeCheckoutUrl", () => {
  it.each([
    ["https://pay.payos.vn/web/abc", "https://pay.payos.vn/web/abc"],
    ["https://payos.vn/x", "https://payos.vn/x"],
    ["http://pay.payos.vn/web/abc", null],
    ["https://payos.vn.evil.test/x", null],
    ["javascript:alert(1)", null],
    [undefined, null],
  ])("%s → %s", (input, want) => {
    expect(safeCheckoutUrl(input)).toBe(want);
  });
});
