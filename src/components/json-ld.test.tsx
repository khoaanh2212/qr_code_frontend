// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { JsonLd, jsonLdText } from "./json-ld";

afterEach(cleanup);

describe("jsonLdText", () => {
  it("escapes characters that could end the script element, and still parses back", () => {
    const data = { name: "</script><script>alert(1)</script> & \u2028" };
    const text = jsonLdText(data);
    expect(text).not.toMatch(/[<>&\u2028\u2029]/);
    expect(JSON.parse(text)).toEqual(data);
  });
});

describe("JsonLd", () => {
  it("renders one ld+json script with the data", () => {
    const { container } = render(<JsonLd data={{ "@type": "Thing", name: "a<b" }} />);
    const scripts = container.querySelectorAll('script[type="application/ld+json"]');
    expect(scripts).toHaveLength(1);
    expect(JSON.parse(scripts[0].textContent ?? "")).toEqual({ "@type": "Thing", name: "a<b" });
  });
});
