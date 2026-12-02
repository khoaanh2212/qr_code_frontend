// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LOCALES } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import { en } from "@/i18n/messages/en";
import { TypePicker } from "./type-picker";

afterEach(cleanup);

describe("TypePicker", () => {
  it("names the GS1 product type in words, not its API name", () => {
    render(<TypePicker t={en.generator} types={[{ type: "gs1", fields: [] }]} value="gs1" hrefs={{ gs1: "/" }} onPick={() => {}} />);
    expect(screen.getByRole("link", { name: "Product (GS1)" })).toBeTruthy();
  });

  it("names the static vCard type \"vCard\"", () => {
    render(<TypePicker t={en.generator} types={[{ type: "vcard", fields: [] }]} value="vcard" hrefs={{ vcard: "/vcard-qr-code" }} onPick={() => {}} />);
    expect(screen.getByRole("link", { name: "vCard" }).getAttribute("aria-current")).toBe("page");
  });

  it("labels every GS1 field in every language", async () => {
    for (const locale of LOCALES) {
      const t = (await loadMessages(locale)).generator;
      for (const field of ["gtin", "batch", "serial", "expiry"] as const) {
        expect(t.fields.gs1[field].label, `${locale} ${field}`).toBeTruthy();
      }
      expect(t.types.gs1, locale).toBeTruthy();
    }
  });
});
