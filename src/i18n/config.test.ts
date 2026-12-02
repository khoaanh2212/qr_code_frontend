import { describe, expect, it } from "vitest";
import { QR_PAGE_PATHS } from "@/lib/qr/type-pages";
import { USE_CASE_PATHS } from "@/lib/qr/use-case-pages";
import { DEFAULT_LOCALE, LOCALES, LOCALIZED_SLUGS, format, isLocale, localizePath, splitLocale } from "./config";

describe("locales", () => {
  it("English is the default and listed first", () => {
    expect(DEFAULT_LOCALE).toBe("en");
    expect(LOCALES[0]).toBe("en");
    expect([...LOCALES].sort()).toEqual(["de", "en", "es", "fr", "pt", "vi"]);
  });

  it.each(["en", "vi", "pt"])("%s is a locale", (l) => expect(isLocale(l)).toBe(true));
  it.each(["", "EN", "vn", "en-US", "app", "__proto__", "constructor"])("%j is not a locale", (l) =>
    expect(isLocale(l)).toBe(false),
  );
});

describe("splitLocale", () => {
  it.each([
    ["/", { locale: "en", rest: "/", explicit: false }],
    ["/login", { locale: "en", rest: "/login", explicit: false }],
    ["/app/codes/1", { locale: "en", rest: "/app/codes/1", explicit: false }],
    ["/vi", { locale: "vi", rest: "/", explicit: true }],
    ["/vi/", { locale: "vi", rest: "/", explicit: true }],
    ["/vi/login", { locale: "vi", rest: "/login", explicit: true }],
    ["/en", { locale: "en", rest: "/", explicit: true }],
    ["/en/app", { locale: "en", rest: "/app", explicit: true }],
    ["/video", { locale: "en", rest: "/video", explicit: false }],
    ["/vi-login", { locale: "en", rest: "/vi-login", explicit: false }],
    ["/VI/login", { locale: "en", rest: "/VI/login", explicit: false }],
    // A localized slug names the page's real (English) path.
    ["/vi/ma-qr-wifi", { locale: "vi", rest: "/wifi-qr-code", explicit: true }],
    ["/vi/ma-qr-wifi/opengraph-image-x1", { locale: "vi", rest: "/wifi-qr-code/opengraph-image-x1", explicit: true }],
    ["/vi/wifi-qr-code", { locale: "vi", rest: "/wifi-qr-code", explicit: true }],
    ["/de/ma-qr-wifi", { locale: "de", rest: "/ma-qr-wifi", explicit: true }],
    ["/ma-qr-wifi", { locale: "en", rest: "/ma-qr-wifi", explicit: false }],
  ])("%s", (path, want) => {
    expect(splitLocale(path)).toEqual(want);
  });
});

describe("localizePath", () => {
  it.each([
    ["en", "/", "/"],
    ["en", "/login", "/login"],
    ["vi", "/", "/vi"],
    ["vi", "/login", "/vi/login"],
    ["de", "/app/codes?x=1", "/de/app/codes?x=1"],
    ["vi", "/wifi-qr-code", "/vi/ma-qr-wifi"],
    ["vi", "/wifi-qr-code?x=1#a", "/vi/ma-qr-wifi?x=1#a"],
    ["vi", "/qr-codes-for-restaurants", "/vi/ma-qr-cho-nha-hang"],
    ["vi", "/barcode-generator", "/vi/tao-ma-vach"],
    ["vi", "/wifi-qr-code/opengraph-image-x1", "/vi/ma-qr-wifi/opengraph-image-x1"],
    ["vi", "/wifi-qr-code-x", "/vi/wifi-qr-code-x"],
    ["de", "/wifi-qr-code", "/de/wifi-qr-code"],
    ["en", "/wifi-qr-code", "/wifi-qr-code"],
  ] as const)("%s %s -> %s", (locale, path, want) => {
    expect(localizePath(locale, path)).toBe(want);
  });
});

describe("LOCALIZED_SLUGS", () => {
  const keywordPages = [...QR_PAGE_PATHS, ...USE_CASE_PATHS, "/barcode-generator"].map((p) => p.slice(1));
  const vi = LOCALIZED_SLUGS.vi ?? {};

  it("gives every keyword page a Vietnamese slug, and nothing else", () => {
    expect(Object.keys(vi).sort()).toEqual([...keywordPages].sort());
  });

  it("uses unique lowercase ASCII slugs that never clash with a real route's name", () => {
    const slugs = Object.values(vi);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) {
      expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(keywordPages).not.toContain(s);
      expect(["app", "login", "pricing", "privacy", "terms", "signup", "p"]).not.toContain(s);
    }
  });

  it("round-trips: a localized URL splits back to the page's path", () => {
    for (const page of keywordPages) {
      expect(splitLocale(localizePath("vi", `/${page}`)).rest).toBe(`/${page}`);
    }
  });
});

describe("format", () => {
  it("fills named placeholders and leaves unknown ones", () => {
    expect(format("Hi {name}, {n} codes {missing}", { name: "An", n: 3 })).toBe("Hi An, 3 codes {missing}");
  });
});
