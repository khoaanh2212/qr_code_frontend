// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WORKSPACE_KEY } from "@/features/auth/workspaces";
import { format } from "@/i18n/config";
import { en } from "@/i18n/messages/en";
import { ApiError, sessionApi } from "@/lib/api";
import { PENDING_INVITE_KEY } from "@/features/auth/pending-invite";
import { InviteFlow } from "./invite";

const t = en.invite;
const TOKEN = "tok_ABCDEFGHIJKLMNOPQRSTUVWXYZ012345";
const preview = {
  invite: { email: "me@example.com", role: "editor", owner_email: "boss@example.com", inviter_email: "admin@example.com", expires_at: "2026-12-07T00:00:00Z" },
};

let assign: ReturnType<typeof vi.fn>;
let replace: ReturnType<typeof vi.fn>;

function at(path: string, hash = "") {
  assign = vi.fn();
  replace = vi.fn();
  vi.stubGlobal("location", { pathname: path, search: "", hash, assign, replace });
}

function renderFlow(locale: "en" | "vi" = "en") {
  return render(<InviteFlow t={t} roles={en.account.team.roles} session={en.session} locale={locale} />);
}

beforeEach(() => {
  at("/invite", `#token=${TOKEN}`);
  vi.spyOn(history, "replaceState").mockImplementation(() => {});
  localStorage.clear();
  sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Invite page (backend PLAN item 66b)", () => {
  it("shows who invites, into which workspace and with which role, then joins it", async () => {
    const request = vi.spyOn(sessionApi, "request").mockImplementation(async (path) => {
      if (path === "/v1/invites/preview") return preview;
      if (path === "/v1/invites/accept") return { workspace: { id: "w-boss" } };
      throw new Error(path);
    });
    renderFlow();
    const summary = format(t.summary, { inviter: "admin@example.com", workspace: "boss@example.com's workspace", role: "Editor" });
    expect(await screen.findByText(summary)).toBeTruthy();
    expect(request).toHaveBeenCalledWith("/v1/invites/preview", { method: "POST", body: { token: TOKEN } });
    // The token leaves the address bar at once.
    expect(history.replaceState).toHaveBeenCalledWith(history.state, "", "/invite");

    fireEvent.click(screen.getByRole("button", { name: t.accept }));
    await vi.waitFor(() => expect(assign).toHaveBeenCalledWith("/app"));
    expect(request).toHaveBeenCalledWith("/v1/invites/accept", { method: "POST", body: { token: TOKEN } });
    expect(localStorage.getItem(WORKSPACE_KEY)).toBe("w-boss");
    expect(sessionStorage.getItem(PENDING_INVITE_KEY)).toBeNull();
  });

  it("keeps the token in this tab while the visitor signs in, never in the login URL", async () => {
    vi.spyOn(sessionApi, "request").mockRejectedValue(new ApiError(401, "unauthenticated", "no"));
    renderFlow();
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/login?return_to=%2Finvite"));
    expect(sessionStorage.getItem(PENDING_INVITE_KEY)).toBe(TOKEN);
  });

  it("picks the kept token up after signing in", async () => {
    at("/vi/invite");
    sessionStorage.setItem(PENDING_INVITE_KEY, TOKEN);
    const request = vi.spyOn(sessionApi, "request").mockImplementation(async (path) => {
      if (path === "/v1/invites/preview") return preview;
      return { workspace: { id: "w-boss" } };
    });
    renderFlow("vi");
    fireEvent.click(await screen.findByRole("button", { name: t.accept }));
    await vi.waitFor(() => expect(assign).toHaveBeenCalledWith("/vi/app"));
    expect(request).toHaveBeenCalledWith("/v1/invites/preview", { method: "POST", body: { token: TOKEN } });
  });

  it("says the link is incomplete without a token", async () => {
    at("/invite");
    renderFlow();
    expect(await screen.findByText(t.missing)).toBeTruthy();
  });

  it("says an expired or used invitation is gone, and forgets it", async () => {
    vi.spyOn(sessionApi, "request").mockRejectedValue(new ApiError(400, "invalid_token", "bad"));
    renderFlow();
    expect(await screen.findByText(t.invalid)).toBeTruthy();
    expect(sessionStorage.getItem(PENDING_INVITE_KEY)).toBeNull();
  });

  it("tells another account to sign in with the invited address, and logs it out back here", async () => {
    vi.spyOn(sessionApi, "request").mockRejectedValue(new ApiError(403, "invite_email_mismatch", "other"));
    const logout = vi.spyOn(sessionApi, "requestVoid").mockResolvedValue(undefined);
    renderFlow();
    expect(await screen.findByText(t.mismatch)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: t.logout }));
    await vi.waitFor(() => expect(assign).toHaveBeenCalledWith("/login?return_to=%2Finvite"));
    expect(logout).toHaveBeenCalledWith("/v1/auth/logout", { method: "POST" });
    expect(sessionStorage.getItem(PENDING_INVITE_KEY)).toBe(TOKEN);
  });

  it("says when the workspace has no seat left", async () => {
    vi.spyOn(sessionApi, "request").mockImplementation(async (path) => {
      if (path === "/v1/invites/preview") return preview;
      throw new ApiError(409, "member_limit_reached", "full");
    });
    renderFlow();
    fireEvent.click(await screen.findByRole("button", { name: t.accept }));
    expect(await screen.findByText(t.memberLimit)).toBeTruthy();
    expect(assign).not.toHaveBeenCalled();
  });
});
