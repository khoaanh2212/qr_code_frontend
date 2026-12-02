// @vitest-environment jsdom
import { renderHook, waitFor } from "@testing-library/react";
import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { publicApi } from "@/lib/api";
import type { QrCatalog } from "@/lib/qr/types";
import { sanitizeCatalog } from "./sanitize-catalog";
import { useQrTypes } from "./use-qr-types";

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

describe("useQrTypes", () => {
  const prerendered: QrCatalog = { formats: ["png"], types: [{ type: "url", fields: [] }] };
  const fresh: QrCatalog = { formats: ["png"], types: [{ type: "wifi", fields: [] }] };
  const typesCalls = () => vi.mocked(publicApi.request).mock.calls.filter(([path]) => path === "/v1/qr/types").length;

  afterEach(() => vi.restoreAllMocks());

  it("loads the catalog in the browser when the page was prerendered without one", async () => {
    vi.spyOn(publicApi, "request").mockResolvedValue(fresh);
    const { result } = renderHook(() => useQrTypes(null));
    expect(result.current.state.kind).toBe("loading");
    await waitFor(() => expect(result.current.state).toEqual({ kind: "ready", catalog: fresh }));
    expect(typesCalls()).toBe(1);
  });

  it("starts from the prerendered catalog, and loads again only on reload", async () => {
    vi.spyOn(publicApi, "request").mockResolvedValue(fresh);
    const { result } = renderHook(() => useQrTypes(prerendered));
    expect(result.current.state).toEqual({ kind: "ready", catalog: prerendered });
    expect(typesCalls()).toBe(0);
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.state).toEqual({ kind: "ready", catalog: fresh }));
    expect(typesCalls()).toBe(1);
  });
});
