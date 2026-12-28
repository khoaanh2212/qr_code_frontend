// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi, type MockInstance } from "vitest";
import { format } from "@/i18n/config";
import { en } from "@/i18n/messages/en";
import { ApiError, sessionApi } from "@/lib/api";
import type { Submission, SubmissionsPage } from "@/lib/api/types";
import { SubmissionsSection, without } from "./submissions-section";

const t = en.codes.submissions;
const BASE = "/v1/workspaces/w1/codes/c1/submissions";

const sub = (id: number, rating: number, comment = ""): Submission => ({ id, rating, comment, category: "", name: "", email: "", created_at: new Date().toISOString() });

let requestVoid: MockInstance<typeof sessionApi.requestVoid>;

function api(pages: Record<string, SubmissionsPage>) {
  vi.spyOn(sessionApi, "request").mockImplementation(async (path) => {
    const page = pages[String(path)];
    if (!page) throw new Error(`unexpected ${String(path)}`);
    return page;
  });
  requestVoid = vi.spyOn(sessionApi, "requestVoid").mockResolvedValue(undefined);
}

const show = (canEdit = true, thumbs = false) => render(<SubmissionsSection t={t} locale="en" ws="w1" codeId="c1" canEdit={canEdit} thumbs={thumbs} />);

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("SubmissionsSection (backend PLAN item 26b)", () => {
  it("shows the average, the spread and the answers, with comments as plain text", async () => {
    api({
      [`${BASE}?limit=50`]: {
        summary: { count: 3, average: 4, ratings: [0, 0, 1, 1, 1] },
        submissions: [sub(3, 5, "<b>Great</b> coffee"), sub(2, 4), sub(1, 3, "Slow")],
        next_cursor: null,
      },
    });
    show();
    expect(await screen.findByText("4.0")).toBeTruthy();
    expect(screen.getByText(format(t.count, { count: "3" }))).toBeTruthy();
    expect(screen.getByText(format(t.ratingCount, { rating: 5, count: "1" }))).toBeTruthy();
    const list = screen.getByRole("list", { name: t.listTitle });
    // The visitor's markup is shown as typed, never as HTML.
    expect(within(list).getByText("<b>Great</b> coffee")).toBeTruthy();
    expect(list.querySelector("b")).toBeNull();
    expect(within(list).getByText(t.noComment)).toBeTruthy();
    expect(screen.queryByRole("button", { name: t.loadMore })).toBeNull();
  });

  it("shows an answer's category and contact details, as text", async () => {
    api({
      [`${BASE}?limit=50`]: {
        summary: { count: 1, average: 4, ratings: [0, 0, 0, 1, 0] },
        submissions: [{ ...sub(1, 4), category: "Drinks", name: "<i>Lan</i>", email: "lan@example.com" }],
        next_cursor: null,
      },
    });
    show();
    expect(await screen.findByText("Drinks")).toBeTruthy();
    expect(screen.getByText("<i>Lan</i>")).toBeTruthy();
    expect(screen.getByRole("link", { name: "lan@example.com" }).getAttribute("href")).toBe("mailto:lan@example.com");
  });

  it("shows the share of likes on a thumbs page, and the average while older 1-5 ratings remain", async () => {
    api({ [`${BASE}?limit=50`]: { summary: { count: 4, average: 4, ratings: [1, 0, 0, 0, 3] }, submissions: [sub(2, 5), sub(1, 1)], next_cursor: null } });
    show(true, true);
    expect(await screen.findByText("75%")).toBeTruthy();
    const list = screen.getByRole("list", { name: t.listTitle });
    expect(within(list).getByText(t.like)).toBeTruthy();
    expect(within(list).getByText(t.dislike)).toBeTruthy();
    expect(within(list).getByRole("button", { name: /^Delete the Like answer from/ })).toBeTruthy();
    expect(within(screen.getByRole("list", { name: t.spread })).getAllByRole("listitem")).toHaveLength(2);
    cleanup();
    api({ [`${BASE}?limit=50`]: { summary: { count: 2, average: 4, ratings: [0, 0, 1, 0, 1] }, submissions: [sub(2, 5), sub(1, 3)], next_cursor: null } });
    show(true, true);
    expect(await screen.findByText("4.0")).toBeTruthy();
    expect(within(screen.getByRole("list", { name: t.spread })).getAllByRole("listitem")).toHaveLength(5);
  });

  it("loads the next page after the last answer and keeps the summary", async () => {
    api({
      [`${BASE}?limit=50`]: { summary: { count: 2, average: 3, ratings: [0, 0, 2, 0, 0] }, submissions: [sub(2, 3, "First")], next_cursor: "abc" },
      [`${BASE}?limit=50&cursor=abc`]: { summary: { count: 0, average: 0, ratings: [0, 0, 0, 0, 0] }, submissions: [sub(1, 3, "Second")], next_cursor: null },
    });
    show();
    fireEvent.click(await screen.findByRole("button", { name: t.loadMore }));
    expect(await screen.findByText("Second")).toBeTruthy();
    expect(screen.getByText("First")).toBeTruthy();
    expect(screen.getByText(format(t.count, { count: "2" }))).toBeTruthy();
    expect(screen.queryByRole("button", { name: t.loadMore })).toBeNull();
  });

  it("deletes an answer after confirming and updates the summary", async () => {
    api({ [`${BASE}?limit=50`]: { summary: { count: 2, average: 4, ratings: [0, 0, 1, 0, 1] }, submissions: [sub(2, 5, "Love it"), sub(1, 3, "Meh")], next_cursor: null } });
    show();
    const buttons = await screen.findAllByRole("button", { name: /^Delete the \d\/5 answer from/ });
    fireEvent.click(buttons[1]);
    fireEvent.click(screen.getByRole("button", { name: t.deleteConfirm }));
    expect(await screen.findByText("5.0")).toBeTruthy();
    expect(requestVoid).toHaveBeenCalledWith(`${BASE}/1`, { method: "DELETE" });
    expect(screen.queryByText("Meh")).toBeNull();
    expect(screen.getByText(format(t.count, { count: "1" }))).toBeTruthy();
    expect(screen.getByText(t.deleted)).toBeTruthy();
  });

  it("shows the empty state and keeps focus on the heading after the last answer is deleted", async () => {
    api({ [`${BASE}?limit=50`]: { summary: { count: 1, average: 4, ratings: [0, 0, 0, 1, 0] }, submissions: [sub(1, 4, "Only one")], next_cursor: null } });
    show();
    fireEvent.click(await screen.findByRole("button", { name: /^Delete the 4\/5 answer from/ }));
    fireEvent.click(screen.getByRole("button", { name: t.deleteConfirm }));
    expect(await screen.findByText(t.emptyTitle)).toBeTruthy();
    await new Promise((r) => requestAnimationFrame(r));
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: t.title }));
  });

  it("says when a delete is refused and keeps the answer", async () => {
    api({ [`${BASE}?limit=50`]: { summary: { count: 1, average: 4, ratings: [0, 0, 0, 1, 0] }, submissions: [sub(1, 4, "Keep me")], next_cursor: null } });
    requestVoid.mockRejectedValueOnce(new ApiError(403, "forbidden", "no"));
    show();
    fireEvent.click(await screen.findByRole("button", { name: /^Delete the 4\/5 answer from/ }));
    fireEvent.click(screen.getByRole("button", { name: t.deleteConfirm }));
    expect(await screen.findByText(t.forbidden)).toBeTruthy();
    expect(screen.getByText("Keep me")).toBeTruthy();
  });

  it("offers no delete to viewers, and says when there are no answers", async () => {
    api({ [`${BASE}?limit=50`]: { summary: { count: 0, average: 0, ratings: [0, 0, 0, 0, 0] }, submissions: [], next_cursor: null } });
    show(false);
    expect(await screen.findByText(t.emptyTitle)).toBeTruthy();
    expect(screen.queryByRole("button", { name: t.delete })).toBeNull();
  });

  it("offers a retry when the answers cannot load", async () => {
    vi.spyOn(sessionApi, "request").mockRejectedValueOnce(new ApiError(500, "internal", "boom"));
    show();
    expect(await screen.findByText(t.loadFailed)).toBeTruthy();
    expect(screen.getByRole("button", { name: t.retry })).toBeTruthy();
  });
});

describe("without", () => {
  it("recomputes the average from the exact counts, not a rounded average", () => {
    // 7 answers, sum 32 (4.57...): the API might send a rounded 4.6.
    expect(without({ count: 7, average: 4.6, ratings: [0, 0, 1, 1, 5] }, 5)).toEqual({ count: 6, average: 27 / 6, ratings: [0, 0, 1, 1, 4] });
    expect(without({ count: 1, average: 2, ratings: [0, 1, 0, 0, 0] }, 2)).toEqual({ count: 0, average: 0, ratings: [0, 0, 0, 0, 0] });
  });
});
