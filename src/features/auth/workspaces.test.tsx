// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WorkspaceSwitcher } from "@/features/app-shell/workspace-switcher";
import { en } from "@/i18n/messages/en";
import { sessionApi } from "@/lib/api";
import type { Workspace } from "@/lib/api/types";
import { RequireSession, SessionProvider, useWorkspace } from "./require-session";
import { WORKSPACE_KEY, workspaceLabel } from "./workspaces";

const user = {
  id: "u1",
  email: "me@example.com",
  display_name: "",
  role: "user" as const,
  email_verified: true,
  created_at: "2026-01-01T00:00:00Z",
};

const own: Workspace = {
  id: "w-own",
  name: "",
  plan: "free",
  personal: true,
  role: "owner",
  created_at: "2026-01-01T00:00:00Z",
  owner: { email: "me@example.com", display_name: "" },
};
const shared: Workspace = {
  id: "w-shared",
  name: "",
  plan: "advanced",
  personal: true,
  role: "editor",
  created_at: "2026-02-01T00:00:00Z",
  owner: { email: "boss@example.com", display_name: "Lan" },
};

let push: ReturnType<typeof vi.fn>;
vi.mock("next/navigation", () => ({
  usePathname: () => window.location.pathname,
  useRouter: () => ({ push }),
}));

function Current() {
  return <p>current {useWorkspace()?.id ?? "none"}</p>;
}

function renderApp(workspaces: Workspace[]) {
  vi.spyOn(sessionApi, "request").mockResolvedValue({ user, workspaces });
  return render(
    <SessionProvider>
      <WorkspaceSwitcher t={en.session} />
      <RequireSession messages={en.session}>
        <Current />
      </RequireSession>
    </SessionProvider>,
  );
}

beforeEach(() => {
  push = vi.fn();
  localStorage.clear();
  window.history.replaceState(null, "", "/app");
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("workspaceLabel", () => {
  it("names the caller's own workspace, a shared one by its owner, and falls back", () => {
    expect(workspaceLabel(own, en.session)).toBe("My workspace");
    expect(workspaceLabel(shared, en.session)).toBe("Lan's workspace");
    expect(workspaceLabel({ ...shared, owner: { email: "boss@example.com", display_name: "" } }, en.session)).toBe("boss@example.com's workspace");
    expect(workspaceLabel({ ...shared, owner: null }, en.session)).toBe("Shared workspace");
    expect(workspaceLabel({ ...shared, personal: false, name: "Café Team", owner: null }, en.session)).toBe("Café Team");
  });
});

describe("current workspace", () => {
  it("starts in the caller's own workspace, wherever it is listed", async () => {
    renderApp([shared, own]);
    expect(await screen.findByText("current w-own")).toBeTruthy();
  });

  it("comes back to the workspace chosen last time", async () => {
    localStorage.setItem(WORKSPACE_KEY, "w-shared");
    renderApp([own, shared]);
    expect(await screen.findByText("current w-shared")).toBeTruthy();
  });

  it("ignores a remembered workspace the account no longer belongs to", async () => {
    localStorage.setItem(WORKSPACE_KEY, "w-gone");
    renderApp([own, shared]);
    expect(await screen.findByText("current w-own")).toBeTruthy();
  });
});

describe("WorkspaceSwitcher", () => {
  it("is not shown to an account with one workspace", async () => {
    renderApp([own]);
    await screen.findByText("current w-own");
    expect(screen.queryByRole("combobox", { name: "Workspace" })).toBeNull();
  });

  it("switches the workspace and remembers it", async () => {
    renderApp([own, shared]);
    const select = await screen.findByRole("combobox", { name: "Workspace" });
    expect(screen.getByRole("option", { name: "Lan's workspace" })).toBeTruthy();
    fireEvent.change(select, { target: { value: "w-shared" } });
    expect(await screen.findByText("current w-shared")).toBeTruthy();
    expect(localStorage.getItem(WORKSPACE_KEY)).toBe("w-shared");
    expect(push).not.toHaveBeenCalled();
  });

  it("leaves a code's pages for the list: the code belongs to the other workspace", async () => {
    window.history.replaceState(null, "", "/vi/app/codes/c1/insights");
    renderApp([own, shared]);
    fireEvent.change(await screen.findByRole("combobox", { name: "Workspace" }), { target: { value: "w-shared" } });
    expect(push).toHaveBeenCalledWith("/vi/app");
  });
});
