// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi, type MockInstance } from "vitest";
import { format } from "@/i18n/config";
import { en } from "@/i18n/messages/en";
import { ApiError, sessionApi } from "@/lib/api";
import type { Webhook } from "@/lib/api/types";
import { Webhooks } from "./webhooks";

const t = en.account.webhooks;
const SECRET = "whsec_0123456789abcdef0123456789abcdef";

const hook = (over: Partial<Webhook> = {}): Webhook => ({
  id: "h1", url: "https://hooks.example.com/a", enabled: true, created_at: "2026-11-01T00:00:00Z",
  consecutive_failures: 0, last_attempt_at: null, last_status: null, disabled_at: null, ...over,
});

let request: MockInstance<typeof sessionApi.request>;
let requestVoid: MockInstance<typeof sessionApi.requestVoid>;

function api(hooks: Webhook[], create?: () => unknown) {
  request = vi.spyOn(sessionApi, "request").mockImplementation(async (path, opts) => {
    if (path === "/v1/workspaces/w1/webhooks" && opts?.method === "POST") {
      if (create) return create();
      const body = opts.body as { url: string };
      return { webhook: hook({ id: "h9", url: body.url }), secret: SECRET };
    }
    if (path === "/v1/workspaces/w1/webhooks") return { webhooks: hooks };
    if (path === "/v1/workspaces/w1/webhooks/h1/test") return { event_id: "e1" };
    throw new Error(`unexpected ${opts?.method ?? "GET"} ${path}`);
  });
  requestVoid = vi.spyOn(sessionApi, "requestVoid").mockResolvedValue(undefined);
}

const show = () => render(<Webhooks t={t} locale="en" wid="w1" />);

beforeAll(() => {
  // jsdom has <dialog> but not its modal API.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Webhooks (backend PLAN item 70b)", () => {
  it("lists endpoints with their state and last delivery", async () => {
    api([
      hook({ last_attempt_at: new Date().toISOString(), last_status: 500, consecutive_failures: 3 }),
      hook({ id: "h2", url: "https://hooks.example.com/b", enabled: false, disabled_at: "2026-11-30T00:00:00Z" }),
    ]);
    show();
    const list = await screen.findByRole("list", { name: t.listTitle });
    expect(within(list).getByText(/HTTP 500/)).toBeTruthy();
    expect(within(list).getByText(format(t.failures, { count: 3 }))).toBeTruthy();
    expect(within(list).getByText(t.disabled)).toBeTruthy();
    expect(within(list).getByText(t.disabledHelp)).toBeTruthy();
    // A disabled endpoint cannot be tested, only deleted.
    expect(screen.queryByRole("button", { name: format(t.testFor, { url: "https://hooks.example.com/b" }) })).toBeNull();
    expect(screen.getByRole("button", { name: format(t.deleteFor, { url: "https://hooks.example.com/b" }) })).toBeTruthy();
  });

  it("adds an endpoint and shows its secret once", async () => {
    api([]);
    show();
    fireEvent.change(await screen.findByLabelText(t.url), { target: { value: " https://hooks.example.com/new " } });
    fireEvent.click(screen.getByRole("button", { name: t.add }));
    expect(await screen.findByText(SECRET)).toBeTruthy();
    expect(request).toHaveBeenCalledWith("/v1/workspaces/w1/webhooks", { method: "POST", body: { url: "https://hooks.example.com/new" } });
    fireEvent.click(screen.getByRole("button", { name: t.done }));
    expect(screen.queryByText(SECRET)).toBeNull();
    expect(within(screen.getByRole("list", { name: t.listTitle })).getByText("https://hooks.example.com/new")).toBeTruthy();
  });

  it("refuses a non-https URL before sending, and shows the API's URL error on the field", async () => {
    api([], () => {
      throw new ApiError(422, "validation_error", "private", "url");
    });
    show();
    fireEvent.change(await screen.findByLabelText(t.url), { target: { value: "http://x.example.com" } });
    fireEvent.click(screen.getByRole("button", { name: t.add }));
    expect(await screen.findByText(t.errors.url)).toBeTruthy();
    expect(request).not.toHaveBeenCalledWith("/v1/workspaces/w1/webhooks", expect.objectContaining({ method: "POST" }));
    fireEvent.change(screen.getByLabelText(t.url), { target: { value: "https://intranet.local" } });
    fireEvent.click(screen.getByRole("button", { name: t.add }));
    expect(await screen.findByText(t.errors.url)).toBeTruthy();
    expect(request).toHaveBeenCalledWith("/v1/workspaces/w1/webhooks", expect.objectContaining({ method: "POST" }));
  });

  it("shows the limit error", async () => {
    api([], () => {
      throw new ApiError(409, "webhook_limit_reached", "full");
    });
    show();
    fireEvent.change(await screen.findByLabelText(t.url), { target: { value: "https://hooks.example.com/x" } });
    fireEvent.click(screen.getByRole("button", { name: t.add }));
    expect(await screen.findByText(t.errors.limit)).toBeTruthy();
  });

  it("sends a test event", async () => {
    api([hook()]);
    show();
    fireEvent.click(await screen.findByRole("button", { name: format(t.testFor, { url: "https://hooks.example.com/a" }) }));
    expect(await screen.findByText(format(t.testSent, { url: "https://hooks.example.com/a" }))).toBeTruthy();
    expect(request).toHaveBeenCalledWith("/v1/workspaces/w1/webhooks/h1/test", { method: "POST" });
  });

  it("deletes an endpoint after confirming", async () => {
    api([hook()]);
    show();
    fireEvent.click(await screen.findByRole("button", { name: format(t.deleteFor, { url: "https://hooks.example.com/a" }) }));
    fireEvent.click(screen.getByRole("button", { name: t.deleteConfirm }));
    expect(await screen.findByText(format(t.deleted, { url: "https://hooks.example.com/a" }))).toBeTruthy();
    expect(requestVoid).toHaveBeenCalledWith("/v1/workspaces/w1/webhooks/h1", { method: "DELETE" });
    expect(await screen.findByText(t.empty)).toBeTruthy();
  });
});

describe("Webhooks edge cases", () => {
  it("marks an endpoint disabled when its test says so", async () => {
    api([hook()]);
    request.mockImplementation(async (path) => {
      if (path === "/v1/workspaces/w1/webhooks") return { webhooks: [hook()] };
      throw new ApiError(409, "webhook_disabled", "off");
    });
    show();
    fireEvent.click(await screen.findByRole("button", { name: format(t.testFor, { url: "https://hooks.example.com/a" }) }));
    expect(await screen.findByText(t.errors.disabled)).toBeTruthy();
    expect(screen.getByText(t.disabled)).toBeTruthy();
    expect(screen.queryByRole("button", { name: format(t.testFor, { url: "https://hooks.example.com/a" }) })).toBeNull();
  });

  it("says the plan has no API access instead of offering a retry", async () => {
    vi.spyOn(sessionApi, "request").mockRejectedValue(new ApiError(403, "webhooks_not_in_plan", "no"));
    show();
    expect(await screen.findByText(t.errors.notInPlan)).toBeTruthy();
    expect(screen.queryByRole("button", { name: t.retry })).toBeNull();
  });
});
