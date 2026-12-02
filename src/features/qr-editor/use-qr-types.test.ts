import { describe, expect, it } from "vitest";
import { sanitizeCatalog } from "./use-qr-types";

describe("sanitizeCatalog", () => {
  it("puts the types in the reference's order (vCard second), unknown ones last in the API's order", () => {
    const api = ["url", "text", "wifi", "vcard", "zeta", "email", "sms", "phone", "social", "gs1", "alpha"];
    const out = sanitizeCatalog({ formats: ["png"], types: api.map((type) => ({ type, fields: [] })) });
    expect(out.types.map((t) => t.type)).toEqual(["url", "vcard", "text", "wifi", "email", "sms", "phone", "social", "gs1", "zeta", "alpha"]);
  });

  it("drops malformed type and field names", () => {
    const out = sanitizeCatalog({
      formats: ["png"],
      types: [
        { type: "url", fields: [{ name: "url", required: true }, { name: "__proto__", required: false }] },
        { type: "../evil", fields: [] },
        { type: "Bad Type", fields: [] },
      ],
    });
    expect(out.types.map((t) => t.type)).toEqual(["url"]);
    expect(out.types[0].fields.map((f) => f.name)).toEqual(["url"]);
  });
});
