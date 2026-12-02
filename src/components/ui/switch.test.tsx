// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Switch } from "./switch";

afterEach(cleanup);

describe("Switch", () => {
  // WCAG 2.5.3 Label in Name (Lighthouse label-content-name-mismatch): every word inside the
  // control must be in its name, so the help line sits outside it and only describes it.
  it("has the visible label as its whole text and name, and the help as its description", () => {
    const onChange = vi.fn();
    render(<Switch label="Track scans" help="Count every scan." checked={false} onChange={onChange} />);
    const control = screen.getByRole("switch", { name: "Track scans" });
    expect(control.textContent).toBe("Track scans");
    expect(document.getElementById(control.getAttribute("aria-describedby") ?? "")?.textContent).toBe("Count every scan.");
    fireEvent.click(control);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("has no description without help", () => {
    render(<Switch label="Track scans" checked onChange={() => {}} />);
    expect(screen.getByRole("switch", { name: "Track scans" }).hasAttribute("aria-describedby")).toBe(false);
  });
});
