// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { format } from "@/i18n/config";
import { en } from "@/i18n/messages/en";
import { sessionApi } from "@/lib/api";
import type { WorkspaceDetail } from "@/lib/api/types";
import { PlanOverview, usePlanSnapshot, WeeklyScans } from "./plan-overview";

const t = en.codes.list.overview;

// The list's wiring: one read, the overview drawn from it.
function Overview({ workspaceId, locale = "en" }: { workspaceId: string; locale?: "en" | "vi" }) {
  const snapshot = usePlanSnapshot(workspaceId, 0);
  return snapshot ? <PlanOverview t={t} names={names} locale={locale} snapshot={snapshot} /> : null;
}
const names = en.account.plan.names;

function detail(over: Partial<WorkspaceDetail> = {}): { workspace: WorkspaceDetail } {
  return {
    workspace: {
      id: "w1", name: "", plan: "free", personal: true, role: "owner", created_at: "2026-11-01T00:00:00Z",
      limits: { codes: 1, scans_per_month: 10000, members: 1, storage_bytes: 1, templates: 1, scan_retention_months: 13, api_requests_per_month: 0 },
      usage: { codes: 1, storage_bytes: 0, templates: 0, members: 1, scans_this_month: 120 },
      subscription: null,
      ...over,
    },
  };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-03T12:00:00Z"));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("PlanOverview", () => {
  it("tells a free plan that dynamic codes are paid, even with codes from an earlier plan, and offers an upgrade", async () => {
    vi.spyOn(sessionApi, "request").mockResolvedValue(
      detail({ limits: { codes: 0, scans_per_month: 10000, members: 1, storage_bytes: 0, templates: 0, scan_retention_months: 13, api_requests_per_month: 0 } }),
    );
    render(<Overview workspaceId="w1" locale="vi" />);
    const box = await screen.findByRole("region", { name: t.title });
    expect(within(box).getByText(t.paidOnly)).toBeTruthy();
    expect(within(box).queryByRole("meter", { name: t.codes })).toBeNull();
    expect(within(box).queryByText(format(t.of, { used: "1", limit: "0" }))).toBeNull();
    expect(within(box).getByRole("meter", { name: t.scans }).getAttribute("aria-valuenow")).toBe("120");
    expect(within(box).getByText(names.free)).toBeTruthy();
    expect(within(box).getByRole("link", { name: t.upgrade }).getAttribute("href")).toBe("/vi/pricing");
  });

  it("draws a meter for a plan that includes codes", async () => {
    vi.spyOn(sessionApi, "request").mockResolvedValue(detail({ plan: "starter" }));
    render(<Overview workspaceId="w1" />);
    const box = await screen.findByRole("region", { name: t.title });
    expect(within(box).getByRole("meter", { name: t.codes }).getAttribute("aria-valuenow")).toBe("1");
    expect(within(box).getByText(format(t.of, { used: "1", limit: "1" }))).toBeTruthy();
    expect(within(box).queryByText(t.paidOnly)).toBeNull();
  });

  it("shows when a paid plan renews, unlimited scans as text, and links to the plan page", async () => {
    vi.spyOn(sessionApi, "request").mockResolvedValue(
      detail({
        plan: "advanced",
        limits: { codes: 50, scans_per_month: null, members: 2, storage_bytes: 1, templates: 50, scan_retention_months: 13, api_requests_per_month: 3000 },
        subscription: { plan: "advanced", period: "year", status: "active", current_period_end: "2026-12-13T12:00:00Z", cancel_at_period_end: false },
      }),
    );
    render(<Overview workspaceId="w1" />);
    const box = await screen.findByRole("region", { name: t.title });
    expect(within(box).getByText(t.renews)).toBeTruthy();
    expect(within(box).getByText("10 days")).toBeTruthy();
    expect(within(box).getByText(t.unlimited)).toBeTruthy();
    expect(within(box).getByRole("link", { name: t.manage }).getAttribute("href")).toBe("/app/account/plan");
    expect(within(box).queryByRole("link", { name: t.upgrade })).toBeNull();
  });

  it("turns amber with a warning when a cancelled plan ends", async () => {
    vi.spyOn(sessionApi, "request").mockResolvedValue(
      detail({
        plan: "starter",
        subscription: { plan: "starter", period: "month", status: "active", current_period_end: "2026-12-04T12:00:00Z", cancel_at_period_end: true },
      }),
    );
    const { container } = render(<Overview workspaceId="w1" />);
    expect(await screen.findByText(t.ends)).toBeTruthy();
    expect(screen.getByText("1 day")).toBeTruthy();
    expect(container.querySelector(".bg-caution")).toBeTruthy();
  });

  it("counts a far renewal in months, and says nothing about a date already past", async () => {
    const sub = (end: string) => detail({ plan: "advanced", subscription: { plan: "advanced", period: "year", status: "past_due", current_period_end: end, cancel_at_period_end: false } });
    vi.spyOn(sessionApi, "request").mockResolvedValueOnce(sub("2027-12-03T12:00:00Z"));
    render(<Overview workspaceId="w1" />);
    expect(await screen.findByText("12 months")).toBeTruthy();
    cleanup();
    vi.spyOn(sessionApi, "request").mockResolvedValueOnce(sub("2026-12-01T12:00:00Z"));
    render(<Overview workspaceId="w1" />);
    await screen.findByRole("region", { name: t.title });
    expect(screen.queryByText(t.renews)).toBeNull();
  });

  it("never shows another workspace's plan after a switch", async () => {
    let resolveSecond: (v: unknown) => void = () => undefined;
    vi.spyOn(sessionApi, "request")
      .mockResolvedValueOnce(detail())
      .mockImplementationOnce(() => new Promise((r) => (resolveSecond = r)));
    const { rerender } = render(<Overview workspaceId="w1" />);
    await screen.findByRole("region", { name: t.title });
    rerender(<Overview workspaceId="w2" />);
    expect(screen.queryByRole("region", { name: t.title })).toBeNull();
    resolveSecond({ workspace: { ...detail().workspace, id: "w2", plan: "starter" } });
    expect(await screen.findByText(names.starter)).toBeTruthy();
  });

  it("shows nothing when the workspace cannot be read", async () => {
    vi.spyOn(sessionApi, "request").mockRejectedValue(new Error("down"));
    const { container } = render(<Overview workspaceId="w1" />);
    await vi.waitFor(() => expect(sessionApi.request).toHaveBeenCalled());
    expect(container.textContent).toBe("");
  });
});

describe("WeeklyScans", () => {
  const w = en.codes.list.weekly;
  function Weekly() {
    const snapshot = usePlanSnapshot("w1", 0);
    return snapshot ? <WeeklyScans t={w} locale="en" snapshot={snapshot} /> : null;
  }

  it("shows this week's scans and the day the week started", async () => {
    const base = detail().workspace;
    vi.spyOn(sessionApi, "request").mockResolvedValue({ workspace: { ...base, usage: { ...base.usage, scans_this_week: 1234, week_start: "2026-11-30" } } });
    render(<Weekly />);
    const box = await screen.findByRole("region", { name: w.title });
    expect(within(box).getByText("1,234")).toBeTruthy();
    expect(within(box).getByText(format(w.since, { date: "Monday, Nov 30" }))).toBeTruthy();
  });

  it.each([
    ["an older API leaves the week out", undefined],
    ["the week's start is not a date", "soon"],
  ])("shows nothing when %s", async (_, week_start) => {
    const base = detail().workspace;
    const usage = week_start ? { ...base.usage, scans_this_week: 5, week_start } : base.usage;
    vi.spyOn(sessionApi, "request").mockResolvedValue({ workspace: { ...base, usage } });
    const { container } = render(<Weekly />);
    await vi.waitFor(() => expect(sessionApi.request).toHaveBeenCalled());
    expect(container.textContent).toBe("");
  });
});
