/**
 * A hint, in this browser, that someone is signed in: set when the app loads a session, cleared
 * on logout and when the API answers 401. The public pages are prerendered without cookies, so
 * their header reads this to offer the dashboard instead of "Log in". It is not a credential and
 * proves nothing: a stale hint only leads to the dashboard, which sends to the login page.
 */
export const SIGNED_IN_KEY = "proofqr:signed-in";

export function markSignedIn(): void {
  try {
    localStorage.setItem(SIGNED_IN_KEY, "1");
  } catch {
    // Storage blocked: the public header keeps offering "Log in".
  }
}

export function clearSignedIn(): void {
  try {
    localStorage.removeItem(SIGNED_IN_KEY);
  } catch {
    // Storage blocked: nothing was kept.
  }
}

export function isSignedIn(): boolean {
  try {
    return localStorage.getItem(SIGNED_IN_KEY) === "1";
  } catch {
    return false;
  }
}
