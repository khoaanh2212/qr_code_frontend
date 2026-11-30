/**
 * Where an invitation's token waits while the visitor signs in (backend PLAN item 66b): this tab
 * only, never a URL (a `return_to` would carry it to the server's logs). Cleared once the
 * invitation is used, gone or declined, and on logout, so the next person at a shared computer
 * does not inherit it.
 */
export const PENDING_INVITE_KEY = "proofqr:invite";

export function readPendingInvite(): string | null {
  try {
    return sessionStorage.getItem(PENDING_INVITE_KEY);
  } catch {
    return null;
  }
}

export function keepPendingInvite(token: string): void {
  try {
    sessionStorage.setItem(PENDING_INVITE_KEY, token);
  } catch {
    // Storage blocked: the visitor opens the link again after signing in.
  }
}

export function forgetPendingInvite(): void {
  try {
    sessionStorage.removeItem(PENDING_INVITE_KEY);
  } catch {
    // Storage blocked: nothing was kept.
  }
}
