// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { WORKSPACE_KEY } from "@/features/auth/workspaces";
import { format } from "@/i18n/config";
import { en } from "@/i18n/messages/en";
import { ApiError, sessionApi } from "@/lib/api";
import type { Workspace, WorkspaceRole } from "@/lib/api/types";
import type { Invite, Member } from "./api";
import { TeamView } from "./team";

vi.mock("next/navigation", () => ({ usePathname: () => "/app/account/team" }));

const t = en.account.team;

const members: Member[] = [
  { user_id: "u-owner", email: "owner@example.com", display_name: "Lan", role: "owner", joined_at: "2026-11-01T00:00:00Z" },
  { user_id: "u-admin", email: "admin@example.com", display_name: "", role: "admin", joined_at: "2026-11-02T00:00:00Z" },
  { user_id: "u-editor", email: "editor@example.com", display_name: "Minh", role: "editor", joined_at: "2026-11-03T00:00:00Z" },
];
const invites: Invite[] = [
  { id: "i1", email: "new@example.com", role: "viewer", created_at: "2026-11-20T00:00:00Z", expires_at: "2026-11-27T00:00:00Z" },
];

function workspace(role: WorkspaceRole): Workspace {
  return {
    id: "w1", name: "", plan: "advanced", personal: true, role, created_at: "2026-11-01T00:00:00Z",
    owner: { email: "owner@example.com", display_name: "Lan" },
  };
}
const own: Workspace = { id: "w-own", name: "", plan: "free", personal: true, role: "owner", created_at: "2026-10-01T00:00:00Z" };

let request: MockInstance<typeof sessionApi.request>;
let requestVoid: MockInstance<typeof sessionApi.requestVoid>;
let assign: ReturnType<typeof vi.fn>;

function api(over: { invite?: () => unknown; detail?: () => unknown } = {}) {
  request = vi.spyOn(sessionApi, "request").mockImplementation(async (path, opts) => {
    if (path === "/v1/workspaces/w1/members") return { members };
    if (path === "/v1/workspaces/w1/invites" && opts?.method === "POST") {
      if (over.invite) return over.invite();
      const body = opts.body as { email: string; role: WorkspaceRole };
      return { invite: { id: "i2", email: body.email, role: body.role, created_at: "2026-11-30T00:00:00Z", expires_at: "2026-12-07T00:00:00Z" } };
    }
    if (path === "/v1/workspaces/w1/invites") return { invites };
    if (path === "/v1/workspaces/w1/members/u-editor" && opts?.method === "PATCH") {
      return { member: { ...members[2], role: (opts.body as { role: WorkspaceRole }).role } };
    }
    if (path === "/v1/workspaces/w1") {
      if (over.detail) return over.detail();
      return { workspace: { ...workspace("owner"), limits: { members: 5 }, usage: { members: 3 } } };
    }
    throw new Error(`unexpected ${opts?.method ?? "GET"} ${path}`);
  });
  requestVoid = vi.spyOn(sessionApi, "requestVoid").mockResolvedValue(undefined);
}

function renderAs(role: WorkspaceRole, userId: string, email: string) {
  return render(
    <TeamView
      t={t}
      session={en.session}
      locale="en"
      workspace={workspace(role)}
      workspaces={[own, workspace(role)]}
      me={{ id: userId, email, display_name: "", role: "user", email_verified: true, has_password: true, created_at: "2026-01-01T00:00:00Z", language: "en" }}
    />,
  );
}

beforeAll(() => {
  // jsdom has <dialog> but not its modal API.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});

beforeEach(() => {
  assign = vi.fn();
  vi.stubGlobal("location", { ...window.location, assign, pathname: "/app/account/team" });
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Team (backend PLAN item 66b)", () => {
  it("lists the members with their roles and the seats used", async () => {
    api();
    renderAs("owner", "u-owner", "owner@example.com");
    const list = await screen.findByRole("list", { name: t.membersTitle });
    expect(within(list).getByText("Lan")).toBeTruthy();
    expect(within(list).getByText("admin@example.com")).toBeTruthy();
    expect(screen.getByText(format(t.membersIntro, { workspace: "My workspace" }))).toBeTruthy();
    expect(screen.getByText(format(t.seats, { used: "4", limit: "5" }))).toBeTruthy();
  });

  it("lets the owner change the role of members below them, never their own", async () => {
    api();
    renderAs("owner", "u-owner", "owner@example.com");
    const select = await screen.findByRole("combobox", { name: format(t.roleOf, { name: "Minh" }) });
    expect(screen.queryByRole("combobox", { name: format(t.roleOf, { name: "Lan" }) })).toBeNull();
    fireEvent.change(select, { target: { value: "viewer" } });
    expect(await screen.findByText(format(t.roleChanged, { name: "Minh", role: t.roles.viewer }))).toBeTruthy();
    expect(request).toHaveBeenCalledWith("/v1/workspaces/w1/members/u-editor", { method: "PATCH", body: { role: "viewer" } });
  });

  it("lets an admin manage editors and viewers only", async () => {
    api();
    renderAs("admin", "u-admin", "admin@example.com");
    await screen.findByRole("combobox", { name: format(t.roleOf, { name: "Minh" }) });
    expect(screen.queryByRole("button", { name: format(t.remove, { name: "Lan" }) })).toBeNull();
    // An admin invites editors and viewers.
    const role = screen.getByRole("combobox", { name: t.role });
    expect(within(role).queryByRole("option", { name: t.roles.admin })).toBeNull();
  });

  it("removes a member after confirming", async () => {
    api();
    renderAs("owner", "u-owner", "owner@example.com");
    fireEvent.click(await screen.findByRole("button", { name: format(t.remove, { name: "Minh" }) }));
    fireEvent.click(screen.getByRole("button", { name: t.removeConfirm }));
    expect(await screen.findByText(format(t.removed, { name: "Minh" }))).toBeTruthy();
    expect(requestVoid).toHaveBeenCalledWith("/v1/workspaces/w1/members/u-editor", { method: "DELETE" });
    expect(screen.queryByText("Minh")).toBeNull();
  });

  it("sends an invitation and lists it as open", async () => {
    api();
    renderAs("owner", "u-owner", "owner@example.com");
    fireEvent.change(await screen.findByLabelText(t.email), { target: { value: " Kim@Example.com " } });
    fireEvent.change(screen.getByRole("combobox", { name: t.role }), { target: { value: "admin" } });
    fireEvent.click(screen.getByRole("button", { name: t.send }));
    expect(await screen.findByText(format(t.sent, { email: "kim@example.com" }))).toBeTruthy();
    expect(request).toHaveBeenCalledWith("/v1/workspaces/w1/invites", { method: "POST", body: { email: "kim@example.com", role: "admin" } });
    const open = screen.getByRole("list", { name: t.invitesTitle });
    expect(within(open).getByText("kim@example.com")).toBeTruthy();
  });

  it("checks the address before sending", async () => {
    api();
    renderAs("owner", "u-owner", "owner@example.com");
    fireEvent.change(await screen.findByLabelText(t.email), { target: { value: "not-an-address" } });
    fireEvent.click(screen.getByRole("button", { name: t.send }));
    expect(await screen.findByText(t.errors.email)).toBeTruthy();
    expect(request).not.toHaveBeenCalledWith("/v1/workspaces/w1/invites", expect.objectContaining({ method: "POST" }));
  });

  it("says when every seat is taken", async () => {
    api({ invite: () => Promise.reject(new ApiError(409, "member_limit_reached", "full")) });
    renderAs("owner", "u-owner", "owner@example.com");
    fireEvent.change(await screen.findByLabelText(t.email), { target: { value: "kim@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: t.send }));
    expect(await screen.findByText(t.errors.memberLimit)).toBeTruthy();
  });

  it("revokes an open invitation", async () => {
    api();
    renderAs("owner", "u-owner", "owner@example.com");
    fireEvent.click(await screen.findByRole("button", { name: format(t.revokeFor, { email: "new@example.com" }) }));
    expect(await screen.findByText(format(t.revoked, { email: "new@example.com" }))).toBeTruthy();
    expect(requestVoid).toHaveBeenCalledWith("/v1/workspaces/w1/invites/i1", { method: "DELETE" });
  });

  it("shows an editor the members only, and lets them leave", async () => {
    api();
    renderAs("editor", "u-editor", "editor@example.com");
    await screen.findByRole("list", { name: t.membersTitle });
    expect(screen.queryByLabelText(t.email)).toBeNull();
    expect(screen.getByText(t.manageNote)).toBeTruthy();
    expect(request).not.toHaveBeenCalledWith("/v1/workspaces/w1/invites", expect.anything());
    fireEvent.click(screen.getByRole("button", { name: t.leave }));
    fireEvent.click(screen.getByRole("button", { name: t.leaveConfirm }));
    await vi.waitFor(() => expect(assign).toHaveBeenCalledWith("/app"));
    expect(requestVoid).toHaveBeenCalledWith("/v1/workspaces/w1/members/u-editor", { method: "DELETE" });
    expect(localStorage.getItem(WORKSPACE_KEY)).toBe("w-own");
  });

  it("still lists the members when the seat count cannot be loaded", async () => {
    api({ detail: () => Promise.reject(new ApiError(500, "internal", "x")) });
    renderAs("owner", "u-owner", "owner@example.com");
    expect(await screen.findByRole("list", { name: t.membersTitle })).toBeTruthy();
    expect(screen.queryByText(/seats taken/)).toBeNull();
  });

  it("says when the last open invitation is revoked, and keeps focus in the section", async () => {
    api();
    renderAs("owner", "u-owner", "owner@example.com");
    fireEvent.click(await screen.findByRole("button", { name: format(t.revokeFor, { email: "new@example.com" }) }));
    expect(await screen.findByText(t.invitesEmpty)).toBeTruthy();
    await vi.waitFor(() => expect(document.activeElement?.contains(screen.getByText(t.invitesEmpty))).toBe(true));
  });
});
