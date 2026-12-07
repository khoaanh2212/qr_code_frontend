import { describe, expect, it } from "vitest";
import { HOSTED_PAGES, QR_PAGE_PATHS, TYPE_PAGES, hostedPagePath, typePageForSlug, typePagePath } from "./type-pages";

describe("type pages", () => {
  it("gives every QR type exactly one slug", () => {
    const types = TYPE_PAGES.map((p) => p.type);
    expect(new Set(types).size).toBe(types.length);
    expect([...types].sort()).toEqual(["email", "gs1", "phone", "sms", "text", "url", "vcard", "wifi"]);
    expect(new Set(TYPE_PAGES.map((p) => p.slug)).size).toBe(TYPE_PAGES.length);
  });

  it("resolves known slugs and nothing else", () => {
    expect(typePageForSlug("wifi-qr-code")?.type).toBe("wifi");
    expect(typePageForSlug("vcard-qr-code")?.type).toBe("vcard");
    for (const slug of ["wifi", "WIFI-qr-code", "login", "app", "", "constructor", "__proto__", "toString"]) {
      expect(typePageForSlug(slug), slug).toBeUndefined();
    }
  });

  it("builds the unprefixed path of a type's page", () => {
    expect(typePagePath("url")).toBe("/url-qr-code");
    expect(typePagePath("phone")).toBe("/phone-qr-code");
  });
});

describe("hosted page type pages", () => {
  it("never reuses a slug of a QR type's page", () => {
    expect(new Set(QR_PAGE_PATHS).size).toBe(TYPE_PAGES.length + HOSTED_PAGES.length);
  });

  it("builds the unprefixed path of a hosted page type's page", () => {
    expect(hostedPagePath("pdf")).toBe("/pdf-qr-code");
    expect(hostedPagePath("contact")).toBe("/business-card-qr-code");
  });
});
