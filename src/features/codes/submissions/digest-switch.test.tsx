// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { en } from "@/i18n/messages/en";
import { ApiError, sessionApi } from "@/lib/api";
import type { DynamicCode } from "@/lib/api/types";
import { DigestSwitch } from "./digest-switch";

const t = en.codes.submissions;
const code = { id: "c1", submission_digest: false } as DynamicCode;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("DigestSwitch (backend PLAN item 73d)", () => {
  it("switches the daily email, one request at a time, and hands over the saved code", async () => {
    let finish: (v: unknown) => void = () => {};
    const request = vi.spyOn(sessionApi, "request").mockImplementation(() => new Promise((resolve) => (finish = resolve as typeof finish)));
    const onSaved = vi.fn();
    render(<DigestSwitch codes={en.codes} ws="w1" code={code} onSaved={onSaved} />);
    const control = screen.getByRole("switch", { name: t.digest });
    expect(control.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(control);
    fireEvent.click(control);
    expect(request.mock.calls).toEqual([["/v1/workspaces/w1/codes/c1", { method: "PATCH", body: { submission_digest: true } }]]);
    const saved = { ...code, submission_digest: true };
    finish({ code: saved });
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(saved));
  });

  it("says when it could not be saved, and stays as it was", async () => {
    vi.spyOn(sessionApi, "request").mockRejectedValue(new ApiError(500, "internal_error", "boom"));
    const onSaved = vi.fn();
    render(<DigestSwitch codes={en.codes} ws="w1" code={{ ...code, submission_digest: true }} onSaved={onSaved} />);
    fireEvent.click(screen.getByRole("switch", { name: t.digest }));
    expect((await screen.findByText(t.digestFailed)).getAttribute("role")).toBe("alert");
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("true");
    expect(onSaved).not.toHaveBeenCalled();
  });
});
