// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { config } from "@/lib/config";
import { PageViewBeacon } from "./page-view-beacon";

const nav = vi.hoisted(() => ({ path: "/vi/pricing" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.path }));

const send = vi.fn(() => true);

beforeEach(() => {
  nav.path = "/vi/pricing";
  Object.defineProperty(navigator, "sendBeacon", { value: send, configurable: true });
});
afterEach(() => {
  cleanup();
  send.mockClear();
  Reflect.deleteProperty(navigator, "sendBeacon");
  Reflect.deleteProperty(navigator, "globalPrivacyControl");
  Reflect.deleteProperty(navigator, "doNotTrack");
});

describe("PageViewBeacon", () => {
  it("sends the pathname only, once per page", () => {
    window.history.replaceState(null, "", "/vi/pricing?ref=mail#plans");
    const { rerender } = render(<PageViewBeacon />);
    expect(send).toHaveBeenCalledExactlyOnceWith(`${config.apiBaseUrl}/v1/metrics/views`, JSON.stringify({ path: "/vi/pricing" }));
    rerender(<PageViewBeacon />);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("sends again on a client-side route change", () => {
    const { rerender } = render(<PageViewBeacon />);
    nav.path = "/vi/faq";
    rerender(<PageViewBeacon />);
    expect(send).toHaveBeenLastCalledWith(expect.any(String), JSON.stringify({ path: "/vi/faq" }));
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

  it("does nothing without sendBeacon", () => {
    Reflect.deleteProperty(navigator, "sendBeacon");
    expect(() => render(<PageViewBeacon />)).not.toThrow();
  });
});
