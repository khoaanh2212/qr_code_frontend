import type { QrData, QrDesign } from "@/lib/qr/types";
import type { DownloadChoice } from "./preview-panel";

/**
 * The generator's work, handed to the next page when a type tab is followed ("/wifi-qr-code"
 * to "/sms-qr-code"): Next shows a new editor there, or one it kept hidden since an earlier visit.
 * Memory only, set in a click handler and so never on the server; a reload starts over.
 */
export interface Carried {
  type: string;
  /** The route path it was handed to ("/sms-qr-code"); no other page takes it. */
  path: string;
  dataByType: Record<string, QrData>;
  /** Fields left once ("url.url"): their messages stay shown. */
  touched: Record<string, true>;
  design: QrDesign;
  download: DownloadChoice;
}

// shortcut: a navigation that never lands (a Back mid-way) leaves the entry behind; the age limit
// keeps a much later visit of that page from taking it. Upgrade to clearing on route change if needed.
const MAX_AGE_MS = 10_000;

let carried: (Carried & { at: number }) | null = null;

export function carry(work: Carried): void {
  carried = { ...work, at: Date.now() };
}

/** What a type tab handed to the page at `path` just now, if anything. */
export function peekCarried(path: string): Carried | null {
  return carried && carried.path === path && Date.now() - carried.at < MAX_AGE_MS ? carried : null;
}

export function clearCarried(): void {
  carried = null;
}
