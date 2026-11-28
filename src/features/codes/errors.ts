import { authFailure, type AuthMessages } from "@/features/auth/form-rules";
import type { Messages } from "@/i18n/messages";
import { format } from "@/i18n/config";
import { ApiError } from "@/lib/api";

import { SLUG_LIMITS } from "./slug-rules";

export type CodeField = "target_url" | "name" | "colors" | "frame_text" | "short_code" | "social.username" | "social.text";

/** What to show for a failed code request: a field message or a form alert. */
export function codeFailure(
  err: unknown,
  t: Messages["codes"],
  auth: AuthMessages,
): { field?: CodeField; message: string; limit?: boolean } {
  if (!(err instanceof ApiError)) return { message: t.errors.generic };
  switch (err.code) {
    case "validation_error":
      if (err.field === "target_url") return { field: "target_url", message: t.errors.targetUrl };
      if (err.field === "social.text") return { field: "social.text", message: t.errors.socialText };
      // The network comes from a fixed list; a refusal of it is shown at the username next to it.
      if (err.field === "social.username" || err.field === "social.network")
        return { field: "social.username", message: t.errors.socialUsername };
      if (err.field === "short_code") return { field: "short_code", message: t.errors.slugRefused };
      if (err.field === "name") return { field: "name", message: t.errors.generic };
      if (["fg", "bg", "eye_color", "eye_ball_color", "frame_color", "gradient", "fg2", "gradient_angle", "gradient_stops"].includes(err.field ?? ""))
        return { field: "colors", message: t.errors.colors };
      // The caption's message lives with the style picker (generator messages).
      if (err.field === "frame_text") return { field: "frame_text", message: t.errors.generic };
      return { message: t.errors.generic };
    case "email_not_verified":
      return { message: t.errors.verifyFirst };
    case "code_limit_reached":
      // The plan's code limit (backend PLAN item 60): the form offers the plan page with it.
      return { message: t.errors.limit, limit: true };
    case "short_code_taken":
      return { field: "short_code", message: t.errors.slugTaken };
    case "short_code_change_limit":
      return { message: format(t.errors.slugChangeLimit, SLUG_LIMITS) };
    case "short_code_workspace_limit":
      return { message: format(t.errors.slugWorkspaceLimit, SLUG_LIMITS) };
    case "code_locked":
      return { message: t.errors.locked };
    default:
      return { message: authFailure(err, auth).message };
  }
}
