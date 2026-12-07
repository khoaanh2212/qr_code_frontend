// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { en } from "@/i18n/messages/en";
import { vi } from "@/i18n/messages/vi";
import { mapLevel, ScanMap } from "./scan-map";
import { WORLD_PATHS } from "./world-paths";

afterEach(cleanup);

describe("mapLevel", () => {
  it("puts no scans in no step and the most scans in the darkest", () => {
    expect(mapLevel(0, 100)).toBe(0);
    expect(mapLevel(100, 100)).toBe(4);
  });

  it("keeps a country with a single scan visible next to one with many", () => {
    expect(mapLevel(1, 10_000)).toBe(1);
  });

  it("spreads the steps on a square-root scale", () => {
    expect([1, 7, 25, 26, 57, 100].map((n) => mapLevel(n, 100))).toEqual([1, 2, 2, 3, 4, 4]);
  });
});

describe("ScanMap", () => {
  const t = en.codes;
  const entries = [
    { value: "VN", scans: 40 },
    { value: "US", scans: 2 },
    { value: "XX", scans: 9 }, // unknown country: on no map
    { value: "", scans: 3 },
  ];

  function shapes(container: HTMLElement) {
    return container.querySelectorAll("path[data-country]");
  }

  it("draws every country and fills the ones with scans by how many", () => {
    const { container } = render(<ScanMap t={t} locale="en" entries={entries} />);
    expect(shapes(container)).toHaveLength(Object.keys(WORLD_PATHS).length);
    expect(container.querySelector('path[data-country="VN"]')?.getAttribute("data-level")).toBe("4");
    expect(container.querySelector('path[data-country="US"]')?.getAttribute("data-level")).toBe("1");
    expect(container.querySelector('path[data-country="FR"]')?.getAttribute("data-level")).toBe("0");
  });

  it("names the country and its scans on hover, in the page's language", () => {
    const { container } = render(<ScanMap t={vi.codes} locale="vi" entries={entries} />);
    fireEvent.mouseOver(container.querySelector('path[data-country="VN"]')!);
    expect(screen.getByText("Việt Nam: 40 lượt quét")).toBeTruthy();
    fireEvent.mouseLeave(container.querySelector("svg")!);
    expect(screen.queryByText(/Việt Nam:/)).toBeNull();
  });

  it("says a country without scans has none", () => {
    const { container } = render(<ScanMap t={t} locale="en" entries={entries} />);
    fireEvent.click(container.querySelector('path[data-country="FR"]')!);
    expect(screen.getByText("France: 0 scans")).toBeTruthy();
  });

  it("shows the scale from one scan to the most in one country, and leaves the numbers to the country list", () => {
    render(<ScanMap t={t} locale="en" entries={entries} />);
    expect(screen.getByText(t.insights.mapFewer)).toBeTruthy();
    expect(screen.getByText(t.insights.mapMore)).toBeTruthy();
    expect(screen.getByRole("figure", { name: t.insights.mapLabel })).toBeTruthy();
  });
});
