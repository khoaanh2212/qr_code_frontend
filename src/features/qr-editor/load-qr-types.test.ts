import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));

const { loadQrCatalog } = await import("./load-qr-types");

afterEach(() => vi.unstubAllGlobals());

describe("loadQrCatalog", () => {
  it("returns the sanitized catalog from the API", async () => {
    const body = { formats: ["png"], types: [{ type: "wifi", fields: [] }, { type: "url", fields: [{ name: "bad name", required: true }] }] };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body))));
    expect(await loadQrCatalog()).toEqual({ formats: ["png"], types: [{ type: "url", fields: [] }, { type: "wifi", fields: [] }] });
  });

  it("returns null when the API cannot be reached or answers something else (a build without the API)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("fetch failed"); }));
    expect(await loadQrCatalog()).toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 503 })));
    expect(await loadQrCatalog()).toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ types: "x" }))));
    expect(await loadQrCatalog()).toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ formats: ["png"], types: [{ type: "Bad!", fields: [] }] }))));
    expect(await loadQrCatalog()).toBeNull();
  });
});
