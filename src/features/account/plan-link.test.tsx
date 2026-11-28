// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PlanLink } from "./plan-link";

const pathname = vi.hoisted(() => ({ value: "/vi/app/codes/new" as string | null }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.value }));

afterEach(() => {
  cleanup();
  pathname.value = "/vi/app/codes/new";
});

describe("PlanLink", () => {
  it("leads to the plan and usage page in the page's language", () => {
    render(<PlanLink label="See plan" />);
    expect(screen.getByRole("link", { name: "See plan" }).getAttribute("href")).toBe("/vi/app/account/plan");
  });

  it("falls back to English outside a routed page", () => {
    pathname.value = null;
    render(<PlanLink label="See plan" />);
    expect(screen.getByRole("link", { name: "See plan" }).getAttribute("href")).toBe("/app/account/plan");
  });
});
