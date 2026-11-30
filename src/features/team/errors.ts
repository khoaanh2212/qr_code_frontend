import { format } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { ApiError } from "@/lib/api";
import { DEFAULT_RETRY_AFTER_SECONDS } from "@/lib/api/common-errors";
import type { Member } from "./api";

export type TeamMessages = Messages["account"]["team"];

/** The translated message for a failed team request. Callers send a 401 to the login page first. */
export function teamError(err: unknown, t: TeamMessages): string {
  if (!(err instanceof ApiError)) return t.errors.network;
  switch (err.code) {
    case "member_limit_reached":
      return t.errors.memberLimit;
    case "already_member":
      return t.errors.alreadyMember;
    case "rate_limited":
      return format(t.errors.rateLimited, { seconds: err.retryAfter ?? DEFAULT_RETRY_AFTER_SECONDS });
    case "network_error":
      return t.errors.network;
    case "validation_error":
      return err.field === "email" ? t.errors.email : t.errors.generic;
  }
  if (err.status === 403) return t.errors.forbidden;
  if (err.status === 404) return t.errors.gone;
  return t.errors.generic;
}

/** How a member is named on the page: their display name, else their address. */
export const memberName = (m: Member) => m.display_name || m.email;
