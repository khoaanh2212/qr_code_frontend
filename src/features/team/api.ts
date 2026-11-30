import { sessionApi } from "@/lib/api";
import type { Workspace, WorkspaceDetail, WorkspaceRole } from "@/lib/api/types";

// A workspace's members and invitations (backend PLAN item 66a), in one place.

export interface Member {
  user_id: string;
  email: string;
  display_name: string;
  role: WorkspaceRole;
  joined_at: string;
}

/** An open invitation as the owner and admins see it (never its token). */
export interface Invite {
  id: string;
  email: string;
  role: WorkspaceRole;
  created_at: string;
  expires_at: string;
}

/** An invitation as its link shows it to the invited address. */
export interface InvitePreview {
  email: string;
  role: WorkspaceRole;
  owner_email: string;
  inviter_email: string;
  expires_at: string;
}

const base = (wid: string) => `/v1/workspaces/${encodeURIComponent(wid)}`;

/** The workspace with its plan's limits: the seats the plan has (backend PLAN item 60). */
export function getWorkspaceDetail(wid: string, signal?: AbortSignal) {
  return sessionApi.request<{ workspace: WorkspaceDetail }>(base(wid), { signal });
}

export function listMembers(wid: string, signal?: AbortSignal) {
  return sessionApi.request<{ members: Member[] }>(`${base(wid)}/members`, { signal });
}

export function listInvites(wid: string, signal?: AbortSignal) {
  return sessionApi.request<{ invites: Invite[] }>(`${base(wid)}/invites`, { signal });
}

export function setRole(wid: string, uid: string, role: WorkspaceRole) {
  return sessionApi.request<{ member: Member }>(`${base(wid)}/members/${encodeURIComponent(uid)}`, { method: "PATCH", body: { role } });
}

/** Removes a member; the caller's own id leaves the workspace. */
export function removeMember(wid: string, uid: string) {
  return sessionApi.requestVoid(`${base(wid)}/members/${encodeURIComponent(uid)}`, { method: "DELETE" });
}

export function createInvite(wid: string, body: { email: string; role: WorkspaceRole }) {
  return sessionApi.request<{ invite: Invite }>(`${base(wid)}/invites`, { method: "POST", body });
}

export function revokeInvite(wid: string, id: string) {
  return sessionApi.requestVoid(`${base(wid)}/invites/${encodeURIComponent(id)}`, { method: "DELETE" });
}

/** The token travels in the body, never in a URL (it would reach logs and Referer headers). */
export function previewInvite(token: string) {
  return sessionApi.request<{ invite: InvitePreview }>("/v1/invites/preview", { method: "POST", body: { token } });
}

export function acceptInvite(token: string) {
  return sessionApi.request<{ workspace: Workspace }>("/v1/invites/accept", { method: "POST", body: { token } });
}

const RANK: Record<WorkspaceRole, number> = { viewer: 1, editor: 2, admin: 3, owner: 4 };

/** Roles the caller may grant or manage: those strictly below their own (only owners and admins manage). */
export function manageableRoles(mine: WorkspaceRole): WorkspaceRole[] {
  if (RANK[mine] < RANK.admin) return [];
  return (["admin", "editor", "viewer"] as const).filter((r) => RANK[r] < RANK[mine]);
}
