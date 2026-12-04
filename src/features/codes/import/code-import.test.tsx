// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { RequireSession } from "@/features/auth/require-session";
import { en } from "@/i18n/messages/en";
import { plural } from "@/i18n/plural";
import { ApiError, sessionApi } from "@/lib/api";
import { CodeImport } from "./code-import";

vi.mock("next/navigation", () => ({ usePathname: () => "/app/codes/import" }));

const t = en.codes;
const m = t.imports;
const me = {
  user: { id: "u1", email: "an@example.com", display_name: "An", role: "user" as const, email_verified: true, has_password: true, created_at: "2026-11-01T10:00:00Z" },
  workspaces: [{ id: "w1", name: "Personal", personal: true, role: "owner" }],
};
const IMPORTS = "/v1/workspaces/w1/codes/imports";

let request: MockInstance<typeof sessionApi.request>;
let requestBlob: MockInstance<typeof sessionApi.requestBlob>;
/** What the import request answers: a value, or an error to throw. */
let answer: () => unknown;

beforeEach(() => {
  answer = () => ({ import: { id: "imp1", row_count: 2, created_at: "2026-12-01T10:00:00Z" }, codes: [] });
  request = vi.spyOn(sessionApi, "request").mockImplementation(async (path, opts) => {
    if (path === "/v1/me") return me;
    if (path === IMPORTS && opts?.method === "POST") return answer();
    throw new Error(`unexpected ${opts?.method ?? "GET"} ${path}`);
  });
  requestBlob = vi.spyOn(sessionApi, "requestBlob").mockResolvedValue(new Blob(["x"]));
  vi.stubGlobal("location", { assign: vi.fn(), replace: vi.fn(), pathname: "/app/codes/import", search: "" });
  URL.createObjectURL = vi.fn(() => "blob:x");
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {}); // jsdom cannot download
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const show = () =>
  render(
    <RequireSession messages={en.session}>
      <CodeImport t={t} auth={en.auth} locale="en" captcha={{ siteKey: null, nonce: null, devToken: "dev-token" }} />
    </RequireSession>,
  );
const csv = (name = "codes.csv", size?: number) => {
  const file = new File(["name,target_url\nMenu,https://example.com\n"], name, { type: "text/csv" });
  if (size !== undefined) Object.defineProperty(file, "size", { value: size });
  return file;
};
const pick = async (file: File) => fireEvent.change(await screen.findByLabelText(new RegExp(m.choose)), { target: { files: [file] } });
const submit = () => act(async () => void fireEvent.click(screen.getByRole("button", { name: m.submit })));
const posts = () => request.mock.calls.filter(([p, o]) => p === IMPORTS && o?.method === "POST").map(([, o]) => o?.body as FormData);

describe("CodeImport", () => {
  it("offers the plans instead of the import on the free plan", async () => {
    request.mockImplementation(async (path) => {
      if (path === "/v1/me") return { ...me, workspaces: [{ ...me.workspaces[0]!, plan: "free" }] };
      throw new Error(`unexpected ${path}`);
    });
    show();
    expect(await screen.findByRole("heading", { name: t.upgrade.title })).toBeTruthy();
    expect(screen.getByRole("link", { name: t.upgrade.cta }).getAttribute("href")).toBe("/pricing");
    expect(screen.queryByRole("button", { name: m.submit })).toBeNull();
  });

  it("offers the template and says the column rules and limits", async () => {
    show();
    const link = await screen.findByRole("link", { name: m.template });
    expect(link.getAttribute("href")).toBe("/downloads/codes-import.csv");
    expect(link.hasAttribute("download")).toBe(true);
    const columns = screen.getByRole("table", { name: m.columnsCaption });
    for (const c of ["name", "target_url", "fg", "bg", "module", "eye", "frame", "frame_text"]) expect(within(columns).getByText(c)).toBeTruthy();
    expect(screen.getByText(m.limits)).toBeTruthy();
  });

  it("checks the file before sending it: present, a .csv, at most 2 MB", async () => {
    show();
    await screen.findByLabelText(new RegExp(m.choose));
    await submit();
    expect(screen.getByRole("alert").textContent).toBe(m.errors.missing);
    await pick(csv("codes.xlsx"));
    await submit();
    expect(screen.getByRole("alert").textContent).toBe(m.errors.notCsv);
    await pick(csv("codes.csv", 2 * 1024 * 1024 + 1));
    await submit();
    expect(screen.getByRole("alert").textContent).toBe(m.errors.tooBig);
    expect(posts()).toEqual([]);
  });

  it("sends the file with the captcha token, then offers the short links and both image downloads", async () => {
    show();
    const file = csv("Codes.CSV");
    await pick(file);
    await submit();
    const [form] = posts();
    expect(form?.get("file")).toBe(file);
    expect(form?.get("captcha_token")).toBe("dev-token");
    expect(await screen.findByText(plural("en", m.done, 2))).toBeTruthy();

    await act(async () => void fireEvent.click(screen.getByRole("button", { name: m.downloadCsv })));
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: m.downloadPng })));
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: m.downloadSvg })));
    expect(requestBlob.mock.calls.map(([p, , accept]) => [p, accept])).toEqual([
      [`${IMPORTS}/imp1/codes.csv`, "text/csv"],
      [`${IMPORTS}/imp1/images.zip?format=png`, "application/zip"],
      [`${IMPORTS}/imp1/images.zip?format=svg`, "application/zip"],
    ]);
    expect(screen.getByRole("link", { name: m.backToList }).getAttribute("href")).toBe("/app");

    // The imported file is cleared: submitting again cannot create the codes twice.
    await submit();
    expect(posts()).toHaveLength(1);
    expect(screen.getAllByRole("alert").map((a) => a.textContent).join(" ")).toContain(m.errors.missing);
  });

  it("lists the refused rows with translated headers, says nothing was created and that the list is cut", async () => {
    answer = () => {
      throw new ApiError(422, "import_invalid", "some rows are invalid", undefined, undefined, {
        error: { code: "import_invalid", message: "some rows are invalid" },
        rows: [
          { row: 2, field: "target_url", message: "target_url must start with https://" },
          { row: 5, field: "fg", message: "fg must be a hex color" },
          { row: "x", field: {}, message: null },
        ],
        truncated: true,
      });
    };
    show();
    await pick(csv());
    await submit();
    const table = await screen.findByRole("table", { name: m.invalidTitle });
    // Focus moves to the refused rows so they are read out; a malformed row is left out.
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: m.invalidTitle }));
    expect(within(table).getAllByRole("columnheader").map((h) => h.textContent)).toEqual([m.rowHead, m.fieldHead, m.problemHead]);
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows.map((r) => within(r).getAllByRole("cell").map((c) => c.textContent))).toEqual([
      ["2", "target_url", "target_url must start with https://"],
      ["5", "fg", "fg must be a hex color"],
    ]);
    expect(screen.getByText(m.truncated)).toBeTruthy();
    expect(screen.queryByText(plural("en", m.done, 2))).toBeNull();
  });

  it("says when the rows do not fit the plan, with the plan link, and takes a new captcha", async () => {
    answer = () => {
      throw new ApiError(403, "code_limit_reached", "code limit reached");
    };
    show();
    await pick(csv());
    await submit();
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe(m.errors.limit));
    expect(screen.getByRole("link", { name: t.errors.limitLink }).getAttribute("href")).toBe("/app/account/plan");
    // A fresh token (the dev token again) is sent with the next try.
    await submit();
    expect(posts()).toHaveLength(2);
    expect(posts()[1]?.get("captcha_token")).toBe("dev-token");
  });

  it("shows a refused file in words with the API's reason", async () => {
    answer = () => {
      throw new ApiError(422, "validation_error", "file has more than 1000 rows", "file");
    };
    show();
    await pick(csv());
    await submit();
    // The reason is part of the alert, so a screen reader reads it out too.
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain(m.errors.file));
    expect(screen.getByRole("alert").textContent).toContain("file has more than 1000 rows");
  });
});
