import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { COOKIE_NOTICE_SEEN_SCRIPT } from "@/features/legal/cookie-notice-seen";

vi.mock("next/font/google", () => ({ Geist: () => ({ variable: "s" }), Geist_Mono: () => ({ variable: "m" }) }));

const { RootDocument } = await import("./root-document");

describe("RootDocument", () => {
  // The cookie notice is hidden before the first paint only if this script runs before it is parsed.
  it("runs the cookie notice script first in <body>, before the page", () => {
    const html = renderToString(
      <RootDocument locale="en">
        <section data-cookie-notice />
      </RootDocument>,
    );
    const script = html.indexOf(COOKIE_NOTICE_SEEN_SCRIPT);
    expect(script).toBeGreaterThan(html.indexOf("<body"));
    expect(script).toBeLessThan(html.indexOf("<section data-cookie-notice"));
  });

  it("carries the request's nonce on private pages, and none on public ones", () => {
    const tag = (nonce?: string) => /<script[^>]*>try\{/.exec(renderToString(<RootDocument locale="en" nonce={nonce}>x</RootDocument>))?.[0];
    expect(tag("abc123XYZ")).toContain('nonce="abc123XYZ"');
    expect(tag()).not.toContain("nonce");
  });
});
