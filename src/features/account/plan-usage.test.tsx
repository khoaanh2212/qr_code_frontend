// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { format } from "@/i18n/config";
import { en } from "@/i18n/messages/en";
import { ApiError, sessionApi } from "@/lib/api";
import type { WorkspaceDetail } from "@/lib/api/types";
import { formatBytes, PlanUsageView } from "./plan-usage";

vi.mock("next/navigation", () => ({ usePathname: () => "/vi/app/account/plan", useSearchParams: () => new URLSearchParams() }));

const t = en.account.plan;

function detail(over: Partial<WorkspaceDetail["usage"]> = {}): { workspace: WorkspaceDetail } {
  return {
    workspace: {
      id: "w1", name: "", plan: "free", personal: true, role: "owner", created_at: "2026-11-01T00:00:00Z",
      limits: { codes: 1000, scans_per_month: 10000, members: 1, storage_bytes: 1073741824, templates: 50, scan_retention_months: 13, api_requests_per_month: 0 },
      usage: { codes: 3, storage_bytes: 2097152, templates: 50, members: 1, scans_this_month: 120, ...over },
    },
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Plan and usage (backend PLAN item 61)", () => {
  it("names the plan and shows each limit as a meter with what is used", async () => {
    const get = vi.spyOn(sessionApi, "request").mockResolvedValue(detail());
    render(<PlanUsageView t={t} locale="en" workspaceId="w1" />);
    expect(await screen.findByText(format(t.current, { plan: t.names.free }))).toBeTruthy();
    expect(get.mock.calls[0][0]).toBe("/v1/workspaces/w1");
    const codes = screen.getByRole("meter", { name: t.meters.codes });
    expect(codes.getAttribute("aria-valuenow")).toBe("3");
    expect(codes.getAttribute("aria-valuemax")).toBe("1000");
    expect(screen.getByText(format(t.of, { used: "3", limit: "1,000" }))).toBeTruthy();
    expect(screen.getByText(format(t.of, { used: "2 MB", limit: "1 GB" }))).toBeTruthy();
    expect(screen.getByRole("meter", { name: t.meters.scans })).toBeTruthy();
  });

  it("explains how plan changes work (Polar subscriptions, backend PLAN item 69)", async () => {
    vi.spyOn(sessionApi, "request").mockResolvedValue(detail());
    render(<PlanUsageView t={t} locale="en" workspaceId="w1" />);
    const rules = await screen.findByRole("region", { name: t.rules.title });
    for (const line of [t.rules.upgrade, t.rules.downgrade, t.rules.cancel, t.rules.limits]) {
      expect(rules.textContent).toContain(line);
    }
  });

  it("says when a limit is reached", async () => {
    vi.spyOn(sessionApi, "request").mockResolvedValue(detail({ templates: 50 }));
    render(<PlanUsageView t={t} locale="en" workspaceId="w1" />);
    await screen.findByRole("meter", { name: t.meters.templates });
    expect(screen.getAllByText(t.full)).toHaveLength(1);
  });

  it("offers a retry when the usage cannot be loaded", async () => {
    const get = vi.spyOn(sessionApi, "request").mockRejectedValueOnce(new ApiError(500, "internal", "x")).mockResolvedValue(detail());
    render(<PlanUsageView t={t} locale="en" workspaceId="w1" />);
    fireEvent.click(await screen.findByRole("button", { name: t.retry }));
    expect(await screen.findByRole("meter", { name: t.meters.codes })).toBeTruthy();
    expect(get).toHaveBeenCalledTimes(2);
  });

  it("never says 'limit reached' for limits the API does not enforce (scans, members)", async () => {
    vi.spyOn(sessionApi, "request").mockResolvedValue(detail({ templates: 1, scans_this_month: 50000, members: 1 }));
    render(<PlanUsageView t={t} locale="en" workspaceId="w1" />);
    const scans = await screen.findByRole("meter", { name: t.meters.scans });
    expect(scans.getAttribute("aria-valuenow")).toBe("10000"); // clamped to the limit
    expect(screen.queryByText(t.full)).toBeNull();
  });
});

describe("Plan tiers (backend PLAN item 60, decided 2026-11-29)", () => {
  it("names the paid plans and shows unlimited scans as text, without a meter", async () => {
    const d = detail({ scans_this_month: 120 });
    d.workspace.plan = "advanced";
    d.workspace.limits.scans_per_month = null;
    vi.spyOn(sessionApi, "request").mockResolvedValue(d);
    render(<PlanUsageView t={t} locale="en" workspaceId="w1" />);
    expect(await screen.findByText(format(t.current, { plan: t.names.advanced }))).toBeTruthy();
    expect(screen.getByText(format(t.of, { used: "120", limit: t.unlimited }))).toBeTruthy();
    expect(screen.queryByRole("meter", { name: t.meters.scans })).toBeNull();
    expect(screen.getByRole("meter", { name: t.meters.codes })).toBeTruthy();
  });

  it("has a name for every plan the API seeds", () => {
    expect(Object.keys(t.names).sort()).toEqual(["advanced", "free", "professional", "starter"]);
  });
});

describe("formatBytes", () => {
  it.each([
    [0, "en", "0 MB"],
    [300 * 1024, "en", "300 kB"],
    [40, "en", "0.1 kB"],
    [2 * 1024 ** 2, "en", "2 MB"],
    [1.5 * 1024 ** 2, "de", "1,5 MB"],
    [1024 ** 3, "en", "1 GB"],
    [1.5 * 1024 ** 3, "en", "1.5 GB"],
  ] as const)("%d bytes in %s is %s", (n, locale, want) => {
    expect(formatBytes(n, locale)).toBe(want);
  });
});

describe("API requests on the plan page", () => {
  it("shows the month's API requests when the plan includes them (backend PLAN item 67)", async () => {
    const d = detail();
    d.workspace.limits.api_requests_per_month = 3000;
    d.workspace.usage.api_requests_this_month = 120;
    vi.spyOn(sessionApi, "request").mockResolvedValue(d);
    render(<PlanUsageView t={t} locale="en" workspaceId="w1" />);
    const api = await screen.findByRole("meter", { name: t.meters.api });
    expect(api.getAttribute("aria-valuenow")).toBe("120");
    expect(api.getAttribute("aria-valuemax")).toBe("3000");
  });

  it("leaves the API meter out when the plan has no API access", async () => {
    vi.spyOn(sessionApi, "request").mockResolvedValue(detail());
    render(<PlanUsageView t={t} locale="en" workspaceId="w1" />);
    await screen.findByRole("meter", { name: t.meters.codes });
    expect(screen.queryByText(t.meters.api)).toBeNull();
  });
});
