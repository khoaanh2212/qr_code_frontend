// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import Link from "next/link";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useUnsavedChanges } from "./use-unsaved-changes";

const MESSAGE = "Leave without saving?";

function Editor({ onNavigate }: { onNavigate: () => void }) {
  const guard = useUnsavedChanges(MESSAGE);
  return (
    <>
      <form onChange={guard.changed}>
        <input aria-label="Name" />
      </form>
      <button type="button" onClick={guard.saved}>
        Save
      </button>
      <Link href="/app" onClick={onNavigate}>
        Back
      </Link>
      <a href="#top">Top</a>
      <a href="mailto:help@example.com">Mail</a>
    </>
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function setup() {
  const navigate = vi.fn();
  const confirm = vi.spyOn(window, "confirm");
  render(<Editor onNavigate={navigate} />);
  return { navigate, confirm };
}

const leave = () => {
  const e = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(e);
  return e.defaultPrevented;
};

describe("useUnsavedChanges", () => {
  it("does nothing while nothing changed", () => {
    const { confirm } = setup();
    fireEvent.click(screen.getByText("Back"));
    expect(confirm).not.toHaveBeenCalled();
    expect(leave()).toBe(false);
  });

  it("asks before an in-app link leaves an edited form, and stays when declined", () => {
    const { confirm, navigate } = setup();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Menu" } });
    confirm.mockReturnValue(false);
    const click = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
    act(() => void screen.getByText("Back").dispatchEvent(click));
    expect(confirm).toHaveBeenCalledWith(MESSAGE);
    expect(click.defaultPrevented).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
    expect(leave()).toBe(true); // reload or closing the tab: the browser asks
  });

  it("lets the link through when the person confirms, and for same-page anchors", () => {
    const { confirm } = setup();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Menu" } });
    confirm.mockReturnValue(true);
    const click = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
    screen.getByText("Back").dispatchEvent(click);
    expect(confirm).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText("Top"));
    fireEvent.click(screen.getByText("Mail"));
    expect(confirm).toHaveBeenCalledTimes(1);
  });

  it("stops asking once the changes are saved", () => {
    const { confirm } = setup();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Menu" } });
    fireEvent.click(screen.getByText("Save"));
    fireEvent.click(screen.getByText("Back"));
    expect(confirm).not.toHaveBeenCalled();
    expect(leave()).toBe(false);
  });
});
