import { describe, expect, it } from "vitest";
import { HOSTED_PAGES } from "@/lib/qr/type-pages";
import { PAGE_TYPE_ICONS, STATIC_TYPE_ICONS } from "./type-icons";

describe("type icons", () => {
  it("give every hosted page type an icon, and no two types the same one", () => {
    for (const { page } of HOSTED_PAGES) expect(PAGE_TYPE_ICONS[page], page).toBeTruthy();
    const all = [...Object.values(STATIC_TYPE_ICONS), ...Object.values(PAGE_TYPE_ICONS)];
    expect(new Set(all).size).toBe(all.length);
  });
});
