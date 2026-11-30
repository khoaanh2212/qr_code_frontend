import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const PRIVATE = join(import.meta.dirname, "../../app/[lang]/(private)");

function segments(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return segments(path);
    return /^(page|layout|default)\.[jt]sx?$/.test(e.name) ? [path] : [];
  });
}

describe("private segments", () => {
  // Private pages render per request (renderPerRequest), so instant-navigation validation can
  // never render them: each one opts out, or the dev server logs "Could not validate that a
  // segment in your UI has instant navigation" on every signed-in page.
  it("every page and layout opts out of instant-navigation validation", () => {
    const files = segments(PRIVATE);
    expect(files.length).toBeGreaterThan(20);
    const missing = files.filter((f) => !/^export const instant = false;$/m.test(readFileSync(f, "utf8")));
    expect(missing.map((f) => f.slice(PRIVATE.length))).toEqual([]);
  });
});
