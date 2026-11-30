import { format } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import type { Workspace } from "@/lib/api/types";

/**
 * Where the workspace chosen in the switcher is remembered: a per-browser convenience, never a
 * permission (the API authorizes every request against the caller's memberships).
 */
export const WORKSPACE_KEY = "proofqr:workspace";

/** The caller's own workspace: personal, and they own it. */
export function isOwnWorkspace(w: Workspace): boolean {
  return w.personal && w.role === "owner";
}

/** The workspace's name for the switcher and the team page. */
export function workspaceLabel(w: Workspace, t: Messages["session"]): string {
  if (isOwnWorkspace(w)) return t.myWorkspace;
  if (w.name) return w.name;
  const owner = w.owner?.display_name || w.owner?.email;
  return owner ? format(t.workspaceOf, { owner }) : t.sharedWorkspace;
}

/** The remembered workspace when the account still belongs to it, else its own, else the first. */
export function pickWorkspace(workspaces: readonly Workspace[], remembered: string | null): Workspace | undefined {
  return workspaces.find((w) => w.id === remembered) ?? workspaces.find(isOwnWorkspace) ?? workspaces[0];
}

/** Storage can be blocked or full (private windows, site data off): then nothing is remembered. */
export function readRememberedWorkspace(): string | null {
  try {
    return localStorage.getItem(WORKSPACE_KEY);
  } catch {
    return null;
  }
}

export function rememberWorkspace(id: string): void {
  try {
    localStorage.setItem(WORKSPACE_KEY, id);
  } catch {
    // Not remembered: the next visit starts in the account's own workspace.
  }
}
