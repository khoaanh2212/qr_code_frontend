import { ApiError, sessionApi } from "@/lib/api";
import { DEFAULT_RETRY_AFTER_SECONDS } from "@/lib/api/common-errors";
import { format } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import type { ApiKey, WorkspaceDetail } from "@/lib/api/types";

// A workspace's API keys (backend PLAN item 67), in one place.

export type ApiKeyMessages = Messages["account"]["apiKeys"];

const base = (wid: string) => `/v1/workspaces/${encodeURIComponent(wid)}`;

export function getWorkspaceDetail(wid: string, signal?: AbortSignal) {
  return sessionApi.request<{ workspace: WorkspaceDetail }>(base(wid), { signal });
}

export function listApiKeys(wid: string, signal?: AbortSignal) {
  return sessionApi.request<{ api_keys: ApiKey[] }>(`${base(wid)}/api-keys`, { signal });
}

/** The secret is in this response only. */
export function createApiKey(wid: string, body: { name: string; role: ApiKey["role"] }) {
  return sessionApi.request<{ api_key: ApiKey; secret: string }>(`${base(wid)}/api-keys`, { method: "POST", body });
}

export function revokeApiKey(wid: string, id: string) {
  return sessionApi.requestVoid(`${base(wid)}/api-keys/${encodeURIComponent(id)}`, { method: "DELETE" });
}

/** The translated message for a failed key request. Callers send a 401 to the login page first. */
export function apiKeyError(err: unknown, t: ApiKeyMessages): string {
  if (!(err instanceof ApiError)) return t.errors.network;
  switch (err.code) {
    case "api_key_limit_reached":
      return t.errors.limit;
    case "api_keys_not_in_plan":
      return t.notInPlan;
    case "rate_limited":
      return format(t.errors.rateLimited, { seconds: err.retryAfter ?? DEFAULT_RETRY_AFTER_SECONDS });
    case "network_error":
      return t.errors.network;
    case "validation_error":
      return err.field === "name" ? t.errors.name : t.errors.generic;
  }
  if (err.status === 403) return t.errors.forbidden;
  if (err.status === 404) return t.errors.gone;
  return t.errors.generic;
}
