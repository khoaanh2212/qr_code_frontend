import { ApiError, sessionApi } from "@/lib/api";
import { DEFAULT_RETRY_AFTER_SECONDS } from "@/lib/api/common-errors";
import { format } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import type { Webhook } from "@/lib/api/types";

// A workspace's webhook endpoints (backend PLAN item 70), in one place.

export type WebhookMessages = Messages["account"]["webhooks"];

const base = (wid: string) => `/v1/workspaces/${encodeURIComponent(wid)}/webhooks`;

export function listWebhooks(wid: string, signal?: AbortSignal) {
  return sessionApi.request<{ webhooks: Webhook[] }>(base(wid), { signal });
}

/** The signing secret is in this response only. */
export function createWebhook(wid: string, url: string) {
  return sessionApi.request<{ webhook: Webhook; secret: string }>(base(wid), { method: "POST", body: { url } });
}

/** Queues a `ping` event; resolves to its ProofQR-Event-Id. */
export function testWebhook(wid: string, id: string) {
  return sessionApi.request<{ event_id: string }>(`${base(wid)}/${encodeURIComponent(id)}/test`, { method: "POST" });
}

export function deleteWebhook(wid: string, id: string) {
  return sessionApi.requestVoid(`${base(wid)}/${encodeURIComponent(id)}`, { method: "DELETE" });
}

/** The translated message for a failed webhook request. Callers send a 401 to the login page first. */
export function webhookError(err: unknown, t: WebhookMessages): string {
  if (!(err instanceof ApiError)) return t.errors.network;
  switch (err.code) {
    case "webhook_limit_reached":
      return t.errors.limit;
    case "webhooks_not_in_plan":
      return t.errors.notInPlan;
    case "webhook_disabled":
      return t.errors.disabled;
    case "rate_limited":
      return format(t.errors.rateLimited, { seconds: err.retryAfter ?? DEFAULT_RETRY_AFTER_SECONDS });
    case "network_error":
      return t.errors.network;
    case "validation_error":
      return err.field === "url" ? t.errors.url : t.errors.generic;
  }
  if (err.status === 403) return t.errors.forbidden;
  if (err.status === 404) return t.errors.gone;
  return t.errors.generic;
}
