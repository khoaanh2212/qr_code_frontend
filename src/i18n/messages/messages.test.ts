import { describe, expect, it } from "vitest";
import { LOCALES } from "../config";
import { en as english } from "./en";
import { loadMessages } from "./index";

function leaves(obj: object, prefix = ""): [string, unknown][] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v !== null && typeof v === "object" ? leaves(v, `${prefix}${k}.`) : [[`${prefix}${k}`, v]],
  );
}

function placeholders(s: string): string[] {
  return [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
}

describe("messages", async () => {
  const en = new Map(leaves(await loadMessages("en")));

  it.each(LOCALES.filter((l) => l !== "en"))("%s has every English key, same placeholders, empty only where English is", async (locale) => {
    const other = new Map(leaves(await loadMessages(locale)));
    expect([...other.keys()].sort()).toEqual([...en.keys()].sort());
    for (const [key, value] of other) {
      expect(typeof value, key).toBe("string");
      expect((value as string).trim() === "", key).toBe((en.get(key) as string).trim() === "");
      expect(placeholders(value as string), key).toEqual(placeholders(en.get(key) as string));
    }
  });

  // Search results show about 155 characters; shorter wastes the snippet, longer gets cut.
  it.each(LOCALES)("%s home description fits a search snippet", async (locale) => {
    const { length } = (await loadMessages(locale)).home.description;
    expect(length).toBeGreaterThanOrEqual(120);
    expect(length).toBeLessThanOrEqual(160);
  });

  // "<metaTitle> | ProofQR" is the home page's <title>: results show about 60 characters.
  it.each(LOCALES)("%s home title for search results fits 60 characters with the brand", async (locale) => {
    const { metaTitle, title } = (await loadMessages(locale)).home;
    expect(`${metaTitle} | ProofQR`.length).toBeLessThanOrEqual(60);
    expect(metaTitle.length).toBeGreaterThan(title.length);
  });

  // The page is found for "free QR code generator": the title names only what is free (scan
  // tracking is paid).
  it("keeps paid features out of the English home title", () => {
    expect(english.home.metaTitle).not.toMatch(/track|scan/i);
    expect(english.home.metaTitle).toMatch(/^Free QR code generator/i);
  });
});
