// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { config } from "@/lib/config";
import { PageViewBeacon } from "./page-view-beacon";

const nav = vi.hoisted(() => ({ path: "/vi/pricing" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.path }));

const send = vi.fn<typeof fetch>(() => Promise.resolve(new Response(null, { status: 204 })));
const bodies = () => send.mock.calls.map(([, init]) => init?.body);

beforeEach(() => {
  nav.path = "/vi/pricing";
  vi.stubGlobal("fetch", send);
});
afterEach(() => {
  cleanup();
  send.mockClear();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "globalPrivacyControl");
  Reflect.deleteProperty(navigator, "doNotTrack");
});

describe("PageViewBeacon", () => {
  it("sends the pathname only, once per page", () => {
    window.history.replaceState(null, "", "/vi/pricing?ref=mail#plans");
    const { rerender } = render(<PageViewBeacon />);
    expect(send).toHaveBeenCalledExactlyOnceWith(
      `${config.apiBaseUrl}/v1/metrics/views`,
      expect.objectContaining({ method: "POST", body: JSON.stringify({ path: "/vi/pricing" }), credentials: "omit", keepalive: true }),
    );
    rerender(<PageViewBeacon />);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("sends again on a client-side route change", () => {
    const { rerender } = render(<PageViewBeacon />);
    nav.path = "/vi/faq";
    rerender(<PageViewBeacon />);
    expect(bodies().at(-1)).toBe(JSON.stringify({ path: "/vi/faq" }));
  });

  it("skips the app and auth pages", () => {
    nav.path = "/vi/app/codes";
    const { rerender } = render(<PageViewBeacon />);
    nav.path = "/login";
    rerender(<PageViewBeacon />);
    expect(send).not.toHaveBeenCalled();
  });

  it("skips when Global Privacy Control is on", () => {
    Object.defineProperty(navigator, "globalPrivacyControl", { value: true, configurable: true });
    render(<PageViewBeacon />);
    expect(send).not.toHaveBeenCalled();
  });

  it("skips when Do Not Track is on", () => {
    Object.defineProperty(navigator, "doNotTrack", { value: "1", configurable: true });
    render(<PageViewBeacon />);
    expect(send).not.toHaveBeenCalled();
  });

  it("ignores a failed request", async () => {
    send.mockRejectedValueOnce(new TypeError("offline"));
    expect(() => render(<PageViewBeacon />)).not.toThrow();
    await Promise.resolve();
  });
});
