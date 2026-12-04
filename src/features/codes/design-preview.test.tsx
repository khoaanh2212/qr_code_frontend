// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { publicApi } from "@/lib/api";
import { DEFAULT_LOOK, type CodeLook } from "./design";
import { useLookPreview } from "./design-preview";

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: vi.fn(() => "blob:1"), revokeObjectURL: vi.fn() }));
  vi.spyOn(publicApi, "requestBlob").mockResolvedValue(new Blob(["png"]));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("useLookPreview", () => {
  it("draws nothing for colors too close, not even the last good drawing (callers show it as current)", async () => {
    const { result, rerender } = renderHook(({ look }: { look: CodeLook }) => useLookPreview(look, "https://s.example/abc"), {
      initialProps: { look: DEFAULT_LOOK },
    });
    await act(async () => void (await vi.advanceTimersByTimeAsync(500)));
    expect(result.current.preview.src).toBe("blob:1");
    rerender({ look: { ...DEFAULT_LOOK, fg: "#f5f5f5" } });
    expect(result.current.blocked).toBe(true);
    expect(result.current.preview.src).toBeNull();
  });
});
