// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi, type MockInstance } from "vitest";
import { format } from "@/i18n/config";
import { en } from "@/i18n/messages/en";
import { ApiError, sessionApi } from "@/lib/api";
import type { ApiKey, Workspace, WorkspaceRole } from "@/lib/api/types";
import { config } from "@/lib/config";
import { ApiKeysView } from "./api-keys";

vi.mock("next/navigation", () => ({ usePathname: () => "/app/account/api" }));

const t = en.account.apiKeys;
const SECRET = "pqr_abcdEFGH0123456789012345678901234567890xyz";

const zapier: ApiKey = {
  id: "k1", name: "Zapier", role: "editor", prefix: "zzzzZZZZ", created_by_email: "ann@example.com",
  created_at: "2026-11-01T00:00:00Z", last_used_at: null,
};

function workspace(role: WorkspaceRole): Workspace {
  return { id: "w1", name: "", plan: "advanced", personal: true, role, created_at: "2026-11-01T00:00:00Z" };
}

let request: MockInstance<typeof sessionApi.request>;
let requestVoid: MockInstance<typeof sessionApi.requestVoid>;

function api({ limit = 3000, create }: { limit?: number; create?: () => unknown } = {}) {
  let keys = [zapier];
  request = vi.spyOn(sessionApi, "request").mockImplementation(async (path, opts) => {
    if (path === "/v1/workspaces/w1") {
      return { workspace: { ...workspace("owner"), limits: { api_requests_per_month: limit }, usage: { api_requests_this_month: 120 } } };
    }
    if (path === "/v1/workspaces/w1/api-keys" && opts?.method === "POST") {
      if (create) return create();
      const body = opts.body as { name: string; role: "editor" | "viewer" };
      const key: ApiKey = { id: "k2", name: body.name, role: body.role, prefix: "abcdEFGH", created_at: "2026-11-30T00:00:00Z", last_used_at: null };
      keys = [key, ...keys];
      return { api_key: key, secret: SECRET };
    }
    if (path === "/v1/workspaces/w1/api-keys") return { api_keys: keys };
    if (path === "/v1/workspaces/w1/webhooks") return { webhooks: [] };
    throw new Error(`unexpected ${opts?.method ?? "GET"} ${path}`);
  });
  requestVoid = vi.spyOn(sessionApi, "requestVoid").mockResolvedValue(undefined);
}

const renderAs = (role: WorkspaceRole, hasPassword = true) =>
  render(<ApiKeysView t={t} tw={en.account.webhooks} locale="en" workspace={workspace(role)} hasPassword={hasPassword} />);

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

describe("API keys (backend PLAN item 67b)", () => {
  it("lists the keys with their prefix, access and use, and the month's usage", async () => {
    api();
    renderAs("owner");
    const list = await screen.findByRole("list", { name: t.listTitle });
    expect(within(list).getByText("Zapier")).toBeTruthy();
    expect(within(list).getByText("pqr_zzzzZZZZ…")).toBeTruthy();
    expect(within(list).getByText(t.neverUsed)).toBeTruthy();
    expect(within(list).getByText(format(t.createdBy, { email: "ann@example.com" }))).toBeTruthy();
    expect(screen.getByText(format(t.usage, { used: "120", limit: "3,000" }))).toBeTruthy();
  });

  it("creates a key and shows its secret once, with a copy button and an example", async () => {
    api();
    renderAs("owner");
    fireEvent.change(await screen.findByLabelText(t.name), { target: { value: "  Stock sync " } });
    fireEvent.change(screen.getByRole("combobox", { name: t.role }), { target: { value: "viewer" } });
    fireEvent.click(screen.getByRole("button", { name: t.create }));
    expect(await screen.findByText(SECRET)).toBeTruthy();
    expect(request).toHaveBeenCalledWith("/v1/workspaces/w1/api-keys", { method: "POST", body: { name: "Stock sync", role: "viewer" } });
    expect(screen.getByRole("button", { name: t.copy })).toBeTruthy();
    expect(screen.getByText(t.newWarning)).toBeTruthy();
    expect(screen.getByText(new RegExp(`${config.apiBaseUrl}/v1/workspaces/w1/codes`))).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: t.done }));
    expect(screen.queryByText(SECRET)).toBeNull();
    expect(within(screen.getByRole("list", { name: t.listTitle })).getByText("Stock sync")).toBeTruthy();
  });

  it("asks for the password when the API wants a fresh confirmation, then creates the key", async () => {
    let asked = 0;
    api({
      create: () => {
        asked++;
        if (asked === 1) throw new ApiError(403, "reauth_required", "confirm");
        return { api_key: { ...zapier, id: "k3", name: "CI" }, secret: SECRET };
      },
    });
    renderAs("owner");
    fireEvent.change(await screen.findByLabelText(t.name), { target: { value: "CI" } });
    fireEvent.click(screen.getByRole("button", { name: t.create }));
    fireEvent.change(await screen.findByLabelText(t.stepUpPassword), { target: { value: "my password" } });
    fireEvent.click(screen.getByRole("button", { name: t.stepUpSubmit }));
    expect(await screen.findByText(SECRET)).toBeTruthy();
    expect(requestVoid).toHaveBeenCalledWith("/v1/me/reauth", { method: "POST", body: { password: "my password" } });
    expect(asked).toBe(2);
  });

  it("checks the name before sending", async () => {
    api();
    renderAs("owner");
    fireEvent.click(await screen.findByRole("button", { name: t.create }));
    expect(await screen.findByText(t.errors.name)).toBeTruthy();
    expect(request).not.toHaveBeenCalledWith("/v1/workspaces/w1/api-keys", expect.objectContaining({ method: "POST" }));
  });

  it("revokes a key after confirming", async () => {
    api();
    renderAs("admin");
    fireEvent.click(await screen.findByRole("button", { name: format(t.revokeFor, { name: "Zapier" }) }));
    fireEvent.click(screen.getByRole("button", { name: t.revokeConfirm }));
    expect(await screen.findByText(format(t.revoked, { name: "Zapier" }))).toBeTruthy();
    expect(requestVoid).toHaveBeenCalledWith("/v1/workspaces/w1/api-keys/k1", { method: "DELETE" });
    expect(await screen.findByText(t.empty)).toBeTruthy();
  });

  it("says when the plan has no API access, without asking for keys", async () => {
    api({ limit: 0 });
    renderAs("owner");
    expect(await screen.findByText(t.notInPlan)).toBeTruthy();
    expect(screen.getByRole("link", { name: t.seePlans })).toBeTruthy();
    expect(request).not.toHaveBeenCalledWith("/v1/workspaces/w1/api-keys", expect.anything());
  });

  it("tells editors and viewers that keys are for the owner and admins", async () => {
    api();
    renderAs("editor");
    expect(await screen.findByText(t.notAdmin)).toBeTruthy();
    expect(request).not.toHaveBeenCalled();
  });
});
