/**
 * Hand-off from the public generator to "New dynamic code": the destination and look travel in
 * sessionStorage (this tab only, never in a URL), so a sign-up or login in between loses nothing.
 * The form reads it while rendering (pure, so safe to call twice) and clears it once mounted.
 */

import { safeLook, type CodeLook } from "./design";

const KEY = "proofqr:dynamic-handoff";

export interface Handoff {
  /** A website or social profile link; empty when a hosted page type is picked. */
  url: string;
  /** A hosted page type to open with ("pdf"), from a hosted page type's public page ("Create this page"). */
  opens?: string;
  fg?: string;
  bg?: string;
  /** Create the code as soon as the form can (the generator's Download with "Track scans" on). */
  auto?: boolean;
  /** Pattern, eyes and frame of the generator's design. */
  style?: Partial<Omit<CodeLook, "fg" | "bg" | "margin">>;
}

export function saveHandoff(h: Handoff): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(h));
  } catch {
    // Storage blocked: the new-code form simply starts empty.
  }
}

export function clearHandoff(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Storage blocked: nothing was saved either.
  }
}

export function readHandoff(): Handoff | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const v: unknown = JSON.parse(raw);
    if (!v || typeof v !== "object" || typeof (v as Handoff).url !== "string") return null;
    const { url, opens, fg, bg, style, auto } = v as Handoff;
    const hex = (c: unknown) => (typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c) ? c : undefined);
    const look = style && typeof style === "object" ? safeLook(style) : {};
    const pageType = typeof opens === "string" && /^[a-z][a-z_]{0,31}$/.test(opens) ? opens : undefined;
    return { url: url.slice(0, 2048), ...(pageType ? { opens: pageType } : {}), ...(auto === true ? { auto } : {}), fg: hex(fg), bg: hex(bg), style: look };
  } catch {
    return null;
  }
}
