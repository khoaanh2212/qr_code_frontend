import { describe, expect, it } from "vitest";
import { en } from "@/i18n/messages/en";
import { ApiError } from "@/lib/api";
import { codeFailure } from "./errors";

describe("codeFailure", () => {
  it("marks the plan's code limit, so the form can offer the plan page (backend PLAN item 61)", () => {
    const failure = codeFailure(new ApiError(403, "code_limit_reached", "full"), en.codes, en.auth);
    expect(failure).toEqual({ message: en.codes.errors.limit, limit: true });
  });

  it("does not mark other refusals", () => {
    expect(codeFailure(new ApiError(403, "code_locked", "locked"), en.codes, en.auth).limit).toBeUndefined();
  });
});
