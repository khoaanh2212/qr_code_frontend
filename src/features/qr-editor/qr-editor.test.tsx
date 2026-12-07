// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { Activity } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { en } from "@/i18n/messages/en";
import { ApiError, publicApi, sessionApi } from "@/lib/api";
import type { MockInstance } from "vitest";
import type { QrCatalog } from "@/lib/qr/types";
import { QrEditor } from "./qr-editor";
import { typewriterFrames } from "./typed-example";
import { clearCarried } from "./tab-carry";

const nav = vi.hoisted(() => ({ pathname: "/vi/url-qr-code" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }));

const t = en.generator;

/** Milliseconds from the first website example until example `n` is fully typed. */
function untilExample(n: number): number {
  const frames = typewriterFrames(t.urlExamples);
  const at = frames.findIndex(([text], i) => i > 0 && text === t.urlExamples[n]);
  return frames.slice(0, at).reduce((ms, [, wait]) => ms + wait, 0);
}

describe("typewriterFrames", () => {
  const examples = ["https://a.test/", "https://a.test/menu", "https://a.test/ev"];
  const frames = typewriterFrames(examples);

  it("keeps the shared start, deletes the old path, then types the new one a letter at a time", () => {
    const texts = frames.map(([text]) => text);
    expect(texts.slice(0, 5)).toEqual(["https://a.test/", "https://a.test/m", "https://a.test/me", "https://a.test/men", "https://a.test/menu"]);
    expect(texts.slice(5, 10)).toEqual(["https://a.test/men", "https://a.test/me", "https://a.test/m", "https://a.test/", "https://a.test/e"]);
    expect(texts.every((x) => x.startsWith("https://a.test/"))).toBe(true);
  });

  it("holds a whole example, deletes faster than it types, and pauses empty in between", () => {
    const wait = (text: string, from = 0) => frames[frames.findIndex(([x], i) => i >= from && x === text)][1];
    expect(wait("https://a.test/menu")).toBe(1500);
    expect(wait("https://a.test/me")).toBe(100); // typing
    expect(wait("https://a.test/me", 5)).toBe(50); // deleting
    expect(wait("https://a.test/", 1)).toBe(450);
  });

  it("comes back to the first example, so it loops", () => {
    expect(frames.at(-1)![0]).toBe("https://a.test/e");
    expect(typewriterFrames(["only"])).toEqual([["only", 1500]]);
  });
});

const catalog: QrCatalog = {
  formats: ["png", "svg"],
  types: [
    { type: "url", fields: [{ name: "url", required: true, max_length: 2000 }] },
    {
      type: "wifi",
      fields: [
        { name: "ssid", required: true, max_length: 32 },
        { name: "password", required: false, max_length: 64 },
        { name: "encryption", required: false, options: ["WPA", "WEP", "nopass"] },
        { name: "hidden", required: false, options: ["true", "false"] },
      ],
    },
  ],
};

let blob: MockInstance<typeof publicApi.requestBlob>;

// jsdom cannot load another page: a followed type link stops here, after the editor saw the click.
const stayInJsdom = (e: Event) => {
  if ((e.target as Element).closest?.("a[href]")) e.preventDefault();
};

/** A signed-in visitor whose chosen workspace has `codes` of `limit` dynamic codes (null: unlimited). */
function signIn(used: number, limit: number | null, role = "owner") {
  localStorage.setItem("proofqr:signed-in", "1");
  vi.spyOn(sessionApi, "request").mockImplementation(async (path: string) => {
    if (path === "/v1/me") return { user: { id: "u1" }, workspaces: [{ id: "w1", name: "", personal: true, role }] };
    if (path === "/v1/workspaces/w1") return { workspace: { id: "w1", plan: limit === 0 ? "free" : "starter", role, limits: { codes: limit }, usage: { codes: used } } };
    throw new Error(`unexpected ${path}`);
  });
}

beforeEach(() => {
  // jsdom has no modal dialogs.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.open = false;
  };
  window.addEventListener("click", stayInJsdom);
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.spyOn(publicApi, "request").mockResolvedValue(catalog);
  blob = vi.spyOn(publicApi, "requestBlob").mockResolvedValue(new Blob(["png"], { type: "image/png" }));
  vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: vi.fn(() => "blob:preview"), revokeObjectURL: vi.fn() }));
});

afterEach(() => {
  window.removeEventListener("click", stayInJsdom);
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  clearCarried();
  nav.pathname = "/vi/url-qr-code";
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** The Wi-Fi type card (an icon card is also labelled "Wi-Fi"). */
/** A type tab: a link to the type's page. */
const typeTab = async (type: keyof typeof t.types, scope: HTMLElement = document.body) =>
  within(await within(scope).findByRole("navigation", { name: t.typesLabel })).getByRole("link", { name: t.types[type] });
const wifiType = () => typeTab("wifi");
const current = (el: HTMLElement) => el.getAttribute("aria-current") === "page";

async function settle() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(500);
  });
}

describe("QrEditor layout after qr-code-generator.com's home", () => {
  it("puts content and design in cards that collapse, and says the code is made automatically", async () => {
    render(<QrEditor t={t} locale="en" />);
    await screen.findByLabelText(/Website address/);
    const content = screen.getByRole("button", { name: t.sections.content });
    const design = screen.getByRole("button", { name: t.sections.design });
    expect(content.getAttribute("aria-expanded")).toBe("true");
    expect(design.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText(t.autoHint)).toBeTruthy();
    const url = screen.getByLabelText(/Website address/);
    fireEvent.change(url, { target: { value: "https://example.com" } });
    fireEvent.click(content);
    expect(content.getAttribute("aria-expanded")).toBe("false");
    const body = document.getElementById(content.getAttribute("aria-controls") ?? "");
    expect(body?.hidden).toBe(true);
    fireEvent.click(content);
    expect(body?.hidden).toBe(false);
    expect((screen.getByLabelText(/Website address/) as HTMLInputElement).value).toBe("https://example.com");
  });

  it("keeps the design options' state across a collapse", async () => {
    render(<QrEditor t={t} locale="en" />);
    await screen.findByLabelText(/Website address/);
    fireEvent.click(screen.getByRole("tab", { name: t.designTabs.colorShape }));
    fireEvent.click(screen.getByRole("checkbox", { name: t.design.perEye }));
    const design = screen.getByRole("button", { name: t.sections.design });
    fireEvent.click(design);
    fireEvent.click(design);
    expect(screen.getByRole("tab", { name: t.designTabs.colorShape }).getAttribute("aria-selected")).toBe("true");
    expect((screen.getByRole("checkbox", { name: t.design.perEye }) as HTMLInputElement).checked).toBe(true);
  });

  it("stops the website examples while typing, and starts over from the first once the field is empty", async () => {
    render(<QrEditor t={t} locale="en" />);
    const url = await screen.findByLabelText(/Website address/);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(untilExample(1) + 10);
    });
    expect(url.getAttribute("placeholder")).toBe(t.urlExamples[1]);
    fireEvent.change(url, { target: { value: "h" } });
    fireEvent.change(url, { target: { value: "" } });
    expect(url.getAttribute("placeholder")).toBe(t.urlExamples[0]);
    url.focus();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6200);
    });
    expect(url.getAttribute("placeholder")).toBe(t.urlExamples[0]);
  });

  it("shows an example in every field, and types the next website example letter by letter", async () => {
    render(<QrEditor t={t} locale="en" />);
    const url = await screen.findByLabelText(/Website address/);
    expect(url.getAttribute("placeholder")).toBe(t.urlExamples[0]);
    // Halfway through typing the second example: the shared start stays, part of the path shows.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(untilExample(1) - 150);
    });
    const partial = url.getAttribute("placeholder")!;
    expect(t.urlExamples[1].startsWith(partial)).toBe(true);
    expect(partial.length).toBeLessThan(t.urlExamples[1].length);
    expect(partial.length).toBeGreaterThan(t.urlExamples[0].length);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(160);
    });
    expect(url.getAttribute("placeholder")).toBe(t.urlExamples[1]);
    cleanup();
    render(<QrEditor t={t} locale="en" initialType="wifi" />);
    const ssid = await screen.findByLabelText(new RegExp(t.fields.wifi.ssid.label.replace(/[()]/g, "\\$&")));
    expect(ssid.getAttribute("placeholder")).toBe(
      t.fields.wifi.ssid.placeholder,
    );
  });

  it("keeps one website example when the visitor prefers reduced motion", async () => {
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce"), addEventListener() {}, removeEventListener() {} }));
    render(<QrEditor t={t} locale="en" />);
    const url = await screen.findByLabelText(/Website address/);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(9000);
    });
    expect(url.getAttribute("placeholder")).toBe(t.urlExamples[0]);
  });

  it("shows a whole example, never a half-typed one, once the field has focus", async () => {
    render(<QrEditor t={t} locale="en" />);
    const url = await screen.findByLabelText(/Website address/);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(untilExample(1) - 150);
    });
    expect(t.urlExamples).not.toContain(url.getAttribute("placeholder"));
    url.focus();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });
    expect(url.getAttribute("placeholder")).toBe(t.urlExamples[0]);
  });
});

describe("QrEditor with a prerendered catalog", () => {
  // The skeleton was shorter than the editor, so the page below shifted on load (CLS).
  it("is in the server HTML as the real editor, not a skeleton", () => {
    const html = renderToString(<QrEditor t={t} locale="en" initialType="wifi" initialCatalog={catalog} />);
    expect(html).not.toContain('aria-busy="true"');
    expect(html).toContain(t.typesLabel);
  });

  it("does not load the catalog again in the browser", async () => {
    render(<QrEditor t={t} locale="en" initialCatalog={catalog} />);
    expect(screen.getByRole("navigation", { name: t.typesLabel })).toBeTruthy();
    await settle();
    expect(vi.mocked(publicApi.request).mock.calls.filter(([path]) => path === "/v1/qr/types")).toHaveLength(0);
  });
});

describe("QrEditor", () => {
  it("builds the form from the catalog and previews through a cacheable GET", async () => {
    render(<QrEditor t={t} locale="en" />);
    const input = await screen.findByLabelText(/Website address/);
    fireEvent.change(input, { target: { value: "https://example.com" } });
    await settle();

    expect(blob).toHaveBeenCalledTimes(1);
    const [path, opts] = blob.mock.calls[0] as [string, { method?: string }];
    expect(path).toMatch(/^\/v1\/qr\/render\?type=url&/);
    expect(opts.method).toBeUndefined();
    expect(await screen.findByAltText(t.preview.alt)).toBeTruthy();
  });

  it("locks scan tracking for a visitor who is not signed in, and asks them to sign up", async () => {
    render(<QrEditor t={t} locale="vi" />);
    await screen.findByLabelText(/Website address/);
    const track = screen.getByRole("switch", { name: t.trackScans });
    await vi.waitFor(() => expect(track.getAttribute("aria-disabled")).toBe("true"));
    fireEvent.click(track);
    expect(track.getAttribute("aria-checked")).toBe("false");
    const g = t.dynamicGate;
    const dialog = screen.getByRole("dialog", { name: g.guestTitle });
    const plan = encodeURIComponent("/vi/app/account/plan");
    expect(within(dialog).getByRole("link", { name: g.signup }).getAttribute("href")).toBe(`/vi/register?return_to=${plan}`);
    expect(within(dialog).getByRole("link", { name: g.login }).getAttribute("href")).toBe(`/vi/login?return_to=${plan}`);
    fireEvent.click(within(dialog).getByRole("button", { name: g.later }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(track); // back where it opened
  });

  it("locks scan tracking for an account with no dynamic code left, and asks it to upgrade", async () => {
    signIn(0, 0); // the free plan has none
    render(<QrEditor t={t} locale="en" />);
    await screen.findByLabelText(/Website address/);
    const track = screen.getByRole("switch", { name: t.trackScans });
    await vi.waitFor(() => expect(track.getAttribute("aria-disabled")).toBe("true"));
    fireEvent.click(track);
    expect(track.getAttribute("aria-checked")).toBe("false");
    const dialog = screen.getByRole("dialog", { name: t.dynamicGate.upgradeTitle });
    expect(within(dialog).getByRole("link", { name: t.dynamicGate.plans }).getAttribute("href")).toBe("/app/account/plan");
  });

  it("turns tracking back off when the lock arrives after a quick click, so Download stays static", async () => {
    signIn(0, 0);
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    render(<QrEditor t={t} locale="en" />);
    fireEvent.change(await screen.findByLabelText(/Website address/), { target: { value: "https://example.com/menu" } });
    const track = screen.getByRole("switch", { name: t.trackScans });
    fireEvent.click(track); // before /v1/me answered
    await vi.waitFor(() => expect(track.getAttribute("aria-disabled")).toBe("true"));
    expect(track.getAttribute("aria-checked")).toBe("false");
    await settle();
    fireEvent.click(screen.getByRole("button", { name: /Download/ }));
    expect(assign).not.toHaveBeenCalled();
    expect(sessionStorage.getItem("proofqr:dynamic-handoff")).toBeNull();
  });

  it("locks it too when the paid plan's codes are all in use, or the account only views the workspace", async () => {
    signIn(2, 2);
    render(<QrEditor t={t} locale="en" />);
    await screen.findByLabelText(/Website address/);
    await vi.waitFor(() => expect(screen.getByRole("switch", { name: t.trackScans }).getAttribute("aria-disabled")).toBe("true"));
    cleanup();
    vi.restoreAllMocks();
    vi.spyOn(publicApi, "request").mockResolvedValue(catalog);
    signIn(0, 50, "viewer");
    render(<QrEditor t={t} locale="en" />);
    await screen.findByLabelText(/Website address/);
    await vi.waitFor(() => expect(screen.getByRole("switch", { name: t.trackScans }).getAttribute("aria-disabled")).toBe("true"));
  });

  it("makes a signed-in visitor's tracked code straight away, in the dashboard, while codes are left", async () => {
    signIn(1, 50);
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    render(<QrEditor t={t} locale="en" />);
    fireEvent.change(await screen.findByLabelText(/Website address/), { target: { value: "https://example.com/menu" } });
    await settle();
    const track = screen.getByRole("switch", { name: t.trackScans });
    await vi.waitFor(() => expect(track.getAttribute("aria-disabled")).toBeNull());
    fireEvent.click(track);
    fireEvent.click(screen.getByRole("button", { name: /Download/ }));
    expect(assign).toHaveBeenCalledWith("/app/codes/new");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(JSON.parse(sessionStorage.getItem("proofqr:dynamic-handoff") ?? "{}")).toMatchObject({ auto: true, url: "https://example.com/menu" });
  });

  it("starts every type with scan tracking off, and toggles from its label too", async () => {
    signIn(0, null);
    render(<QrEditor t={t} locale="en" />);
    await screen.findByLabelText(/Website address/);
    fireEvent.click(screen.getByText(t.trackScans));
    expect(screen.getByRole("switch", { name: t.trackScans }).getAttribute("aria-checked")).toBe("true");
    // To the Wi-Fi page and back: the website page opens again with tracking off.
    fireEvent.click(await wifiType());
    cleanup();
    render(<QrEditor t={t} locale="en" initialType="url" />);
    await screen.findByLabelText(/Website address/);
    expect(screen.getByRole("switch", { name: t.trackScans }).getAttribute("aria-checked")).toBe("false");
  });

  it("offers no scan tracking for types a dynamic code cannot lead to", async () => {
    render(<QrEditor t={t} locale="en" initialType="wifi" />);
    await screen.findByLabelText(/Network name/);
    expect(screen.queryByRole("switch", { name: t.trackScans })).toBeNull();
  });

  it("tracks a social profile's scans as its link", async () => {
    vi.mocked(publicApi.request).mockResolvedValue({
      ...catalog,
      types: [
        ...catalog.types,
        {
          type: "social",
          fields: [
            { name: "network", required: true, options: ["instagram", "tiktok"] },
            { name: "username", required: true },
            { name: "text", required: false },
          ],
        },
      ],
    });
    signIn(0, null);
    vi.stubGlobal("location", { ...window.location, assign: vi.fn() });
    render(<QrEditor t={t} locale="en" initialType="social" />);
    fireEvent.change(await screen.findByLabelText(new RegExp(t.fields.social.username.label)), { target: { value: "@proofqr" } });
    await vi.waitFor(() => expect(screen.getByRole("switch", { name: t.trackScans }).getAttribute("aria-disabled")).toBeNull());
    fireEvent.click(screen.getByRole("switch", { name: t.trackScans }));
    await settle();
    fireEvent.click(screen.getByRole("button", { name: /Download/ }));
    expect(JSON.parse(sessionStorage.getItem("proofqr:dynamic-handoff") ?? "{}").url).toBe("https://www.instagram.com/proofqr/");
    sessionStorage.clear();
  });

  it("offers only the free static types: hosted pages have their own pages, not tabs here", async () => {
    render(<QrEditor t={t} locale="en" />);
    const tabs = within(await screen.findByRole("navigation", { name: t.typesLabel }));
    expect(tabs.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/url-qr-code", "/wifi-qr-code"]);
  });

  it("renders an own caption through the session and asks to sign in on 401", async () => {
    const signedIn = vi
      .spyOn(sessionApi, "requestBlob")
      .mockRejectedValue(new ApiError(401, "unauthenticated", "Sign in first."));
    render(<QrEditor t={t} locale="vi" />);
    fireEvent.change(await screen.findByLabelText(/Website address/), { target: { value: "https://example.com" } });
    fireEvent.click(screen.getByRole("tab", { name: t.designTabs.frame }));
    fireEvent.click(screen.getByRole("radio", { name: t.design.styles.frames.box }));
    fireEvent.change(screen.getByRole("textbox", { name: t.design.frameText }), { target: { value: "Thực đơn" } });
    await settle();

    expect(signedIn).toHaveBeenCalledWith("/v1/me/qr/render", expect.objectContaining({ method: "POST" }));
    expect(screen.getByText(t.design.frameTextSignIn)).toBeTruthy();
    const link = screen.getByRole("link", { name: t.design.frameTextSignInLink });
    expect(link.getAttribute("href")).toBe("/vi/login?return_to=%2Fvi%2Furl-qr-code");
  });

  it("does not call the API until required content is there", async () => {
    render(<QrEditor t={t} locale="en" />);
    await screen.findByLabelText(/Website address/);
    await settle();
    expect(blob).not.toHaveBeenCalled();
    expect(screen.getByText(t.preview.empty)).toBeTruthy();
  });

  it("blocks the download and hides the code when the API refuses the content", async () => {
    blob.mockRejectedValue(new ApiError(422, "validation_error", "url must include a host", "url"));
    render(<QrEditor t={t} locale="en" />);
    const input = await screen.findByLabelText(/Website address/);
    fireEvent.change(input, { target: { value: "https://example.com" } });
    await settle();
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(screen.queryByText(/must include/)).toBeNull();
    expect(screen.getByText(/Fix “Website address”/)).toBeTruthy();
    expect(screen.queryByAltText(t.preview.alt)).toBeNull();
    expect((screen.getByRole("button", { name: /Download/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("keeps the download available when only the preview hit a network error", async () => {
    blob.mockRejectedValueOnce(new ApiError(0, "network_error", "down"));
    render(<QrEditor t={t} locale="en" />);
    const input = await screen.findByLabelText(/Website address/);
    fireEvent.change(input, { target: { value: "https://example.com" } });
    await settle();
    expect(screen.getByText(t.errors.network)).toBeTruthy();
    expect((screen.getByRole("button", { name: /Download/ }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("explains a bad URL at the field without calling the API, and adds https:// to a bare domain", async () => {
    render(<QrEditor t={t} locale="en" />);
    const input = (await screen.findByLabelText(/Website address/)) as HTMLInputElement;
    fireEvent.change(input, { target: { value: "ftp://example.com" } });
    fireEvent.blur(input);
    await settle();
    expect(blob).not.toHaveBeenCalled();
    expect(screen.getByText(t.validation.url)).toBeTruthy();

    fireEvent.change(input, { target: { value: "example.com" } });
    fireEvent.blur(input);
    expect(input.value).toBe("https://example.com");
    await settle();
    expect(blob).toHaveBeenCalledTimes(1);
  });

  it("checks the WPA password length before calling the API", async () => {
    render(<QrEditor t={t} locale="en" initialType="wifi" />);
    fireEvent.change(await screen.findByLabelText(/Network name/), { target: { value: "Office" } });
    const pw = screen.getByLabelText(/Password/);
    fireEvent.change(pw, { target: { value: "short" } });
    fireEvent.blur(pw);
    await settle();
    expect(blob).not.toHaveBeenCalled();
    expect(screen.getByText(t.validation.wpa)).toBeTruthy();
  });

  it("posts Wi-Fi content and hides the password of an open network", async () => {
    render(<QrEditor t={t} locale="en" initialType="wifi" />);
    fireEvent.change(await screen.findByLabelText(/Network name/), { target: { value: "Cafe" } });
    await settle();
    expect(blob).not.toHaveBeenCalled(); // WPA without a password

    fireEvent.change(screen.getByLabelText("Security"), { target: { value: "nopass" } });
    expect(screen.queryByLabelText(/Password/)).toBeNull();
    await settle();
    const [path, opts] = blob.mock.calls[0] as [string, { method?: string; body?: { data: unknown } }];
    expect(path).toBe("/v1/qr/render");
    expect(opts.method).toBe("POST");
    expect(opts.body?.data).toEqual({ ssid: "Cafe", encryption: "nopass" });
  });

  it("opens on the type a per-type page asks for", async () => {
    nav.pathname = "/wifi-qr-code";
    render(<QrEditor t={t} locale="en" initialType="wifi" />);
    expect(await screen.findByLabelText(/Network name/)).toBeTruthy();
    expect(current(await wifiType())).toBe(true);
    // The other types stay one click away, on their own pages.
    expect((await typeTab("url")).getAttribute("href")).toBe("/url-qr-code");
  });

  it("links each type to its page in the visitor's language, the social profile to the social media page", async () => {
    vi.mocked(publicApi.request).mockResolvedValue({
      ...catalog,
      types: [
        ...catalog.types,
        { type: "gs1", fields: [{ name: "gtin", required: true, max_length: 14 }] },
        { type: "social", fields: [{ name: "username", required: true, max_length: 100 }] },
      ],
    });
    render(<QrEditor t={t} locale="vi" initialType="url" />);
    expect((await wifiType()).getAttribute("href")).toBe("/vi/ma-qr-wifi");
    expect((await typeTab("gs1")).getAttribute("href")).toBe("/vi/ma-qr-gs1");
    expect((await typeTab("social")).getAttribute("href")).toBe("/vi/ma-qr-mang-xa-hoi");
    expect(current(await typeTab("url"))).toBe(true);
  });

  it("switches in place to a type of the page being viewed", async () => {
    vi.mocked(publicApi.request).mockResolvedValue({
      ...catalog,
      types: [...catalog.types, { type: "gs1", fields: [{ name: "gtin", required: true, max_length: 14 }] }],
    });
    nav.pathname = "/vi/ma-qr-gs1"; // the GS1 page, opened on another type
    render(<QrEditor t={t} locale="vi" initialType="url" />);
    const gs1 = await typeTab("gs1");
    fireEvent.click(gs1);
    expect(current(gs1)).toBe(true);
    expect(screen.getByLabelText(new RegExp(t.fields.gs1.gtin.label.replace(/[()]/g, "\\$&")))).toBeTruthy();
  });

  it("carries the chosen type and the focus to the page it opens", async () => {
    render(<QrEditor t={t} locale="vi" initialType="url" />);
    fireEvent.change(await screen.findByLabelText(/Website address/), { target: { value: "example.com" } });
    fireEvent.click(await wifiType());
    cleanup();
    // The Wi-Fi page.
    nav.pathname = "/vi/ma-qr-wifi";
    render(<QrEditor t={t} locale="vi" initialType="wifi" />);
    const wifi = await wifiType();
    expect(current(wifi)).toBe(true);
    await settle();
    expect(document.activeElement).toBe(wifi);
  });

  it("hands the work over only to the page it opens, and not to a new tab", async () => {
    render(<QrEditor t={t} locale="vi" initialType="url" />);
    fireEvent.change(await screen.findByLabelText(/Website address/), { target: { value: "example.com" } });
    fireEvent.click(await wifiType());
    cleanup();
    // Another page than the one the tab opened.
    render(<QrEditor t={t} locale="vi" initialType="url" />);
    expect(((await screen.findByLabelText(/Website address/)) as HTMLInputElement).value).toBe("");
    clearCarried();
    cleanup();
    // A new tab or window (cmd-click) opens the page on its own.
    render(<QrEditor t={t} locale="vi" initialType="url" />);
    fireEvent.click(await wifiType(), { metaKey: true });
    cleanup();
    nav.pathname = "/vi/ma-qr-wifi";
    render(<QrEditor t={t} locale="vi" initialType="wifi" />);
    await settle();
    expect(document.activeElement).not.toBe(await wifiType());
  });

  it("carries the field errors already shown and the download format and size", async () => {
    render(<QrEditor t={t} locale="vi" initialType="url" />);
    const input = await screen.findByLabelText(/Website address/);
    fireEvent.change(input, { target: { value: "ftp://example.com" } });
    fireEvent.blur(input);
    expect(screen.getByText(t.validation.url)).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: "svg" }));
    fireEvent.change(screen.getByLabelText(t.download.size), { target: { value: "2048" } });
    fireEvent.click(await wifiType());
    cleanup();

    nav.pathname = "/vi/ma-qr-wifi";
    render(<QrEditor t={t} locale="vi" initialType="wifi" />);
    await screen.findByLabelText(/Network name/);
    await settle();
    expect((screen.getByRole("radio", { name: "svg" }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText(t.download.size) as HTMLInputElement).value).toBe("2048");
    fireEvent.click(await typeTab("url"));
    cleanup();

    nav.pathname = "/vi/ma-qr-link";
    render(<QrEditor t={t} locale="vi" initialType="url" />);
    await screen.findByLabelText(/Website address/);
    await settle();
    // The address was left wrong on the first visit: its message is still there.
    expect(screen.getByText(t.validation.url)).toBeTruthy();
  });

  it("keeps a page's own type when a tab leaves it, and shows the latest work when the page comes back", async () => {
    // Next keeps a page it leaves mounted but hidden (Activity) and shows it again on return.
    const page = (type: string, mode: "visible" | "hidden") => (
      <Activity key={type} mode={mode}>
        <div data-testid={type}>
          <QrEditor t={t} locale="vi" initialType={type} />
        </div>
      </Activity>
    );
    const pageEl = (type: string) => screen.getByTestId(type);

    const { rerender } = render(page("url", "visible"));
    fireEvent.change(await screen.findByLabelText(/Website address/), { target: { value: "example.com" } });
    fireEvent.click(await typeTab("wifi", pageEl("url")));
    const urlPage = within(pageEl("url"));
    expect(current(await typeTab("url", pageEl("url")))).toBe(true);

    nav.pathname = "/vi/ma-qr-wifi";
    rerender(
      <>
        {page("url", "hidden")}
        {page("wifi", "visible")}
      </>,
    );
    await within(pageEl("wifi")).findByLabelText(/Network name/);
    await settle(); // the page has taken over the work handed to it
    const wifiPage = within(pageEl("wifi"));
    fireEvent.click(wifiPage.getByRole("radio", { name: "svg" }));
    fireEvent.change(wifiPage.getByLabelText(t.download.size), { target: { value: "2048" } });
    fireEvent.click(within(pageEl("wifi")).getByRole("tab", { name: t.designTabs.frame }));
    fireEvent.click(within(pageEl("wifi")).getByRole("radio", { name: t.design.styles.frames.box }));
    fireEvent.click(await typeTab("url", pageEl("wifi")));

    nav.pathname = "/vi/ma-qr-link";
    rerender(
      <>
        {page("url", "visible")}
        {page("wifi", "hidden")}
      </>,
    );
    await settle();
    expect(current(await typeTab("url", pageEl("url")))).toBe(true);
    expect((urlPage.getByRole("radio", { name: "svg" }) as HTMLInputElement).checked).toBe(true);
    expect((urlPage.getByLabelText(t.download.size) as HTMLInputElement).value).toBe("2048");
    expect((urlPage.getByLabelText(/Website address/) as HTMLInputElement).value).toBe("example.com");
    fireEvent.click(urlPage.getByRole("tab", { name: t.designTabs.frame }));
    expect((urlPage.getByRole("radio", { name: t.design.styles.frames.box }) as HTMLInputElement).checked).toBe(true);
  });

  it("starts fresh when it was not reached through a type tab", async () => {
    render(<QrEditor t={t} locale="vi" initialType="wifi" />);
    expect(current(await wifiType())).toBe(true);
    await settle();
    expect(document.activeElement).not.toBe(await wifiType());
  });

  it("falls back to the first type when the API does not offer the requested one", async () => {
    render(<QrEditor t={t} locale="en" initialType="sms" />);
    expect(await screen.findByLabelText(/Website address/)).toBeTruthy();
  });

  it("offers a retry when the catalog cannot be loaded", async () => {
    vi.mocked(publicApi.request).mockRejectedValueOnce(new ApiError(0, "network_error", "down"));
    render(<QrEditor t={t} locale="en" />);
    expect(await screen.findByText(t.errors.loadTypes)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: t.errors.retry }));
    expect(await screen.findByLabelText(/Website address/)).toBeTruthy();
  });
});

describe("QrEditor and linear barcodes", () => {
  it("points the GS1 product type to the barcode generator", async () => {
    vi.spyOn(publicApi, "request").mockResolvedValue({
      ...catalog,
      types: [...catalog.types, { type: "gs1", fields: [{ name: "gtin", required: true, max_length: 14 }] }],
    });
    nav.pathname = "/vi/ma-qr-gs1"; // the GS1 page, opened on another type: GS1 opens in place
    render(<QrEditor t={t} locale="vi" initialType="url" />);
    expect(screen.queryByRole("link", { name: t.barcodeLink })).toBeNull();
    fireEvent.click(await typeTab("gs1"));
    expect(screen.getByRole("link", { name: t.barcodeLink }).getAttribute("href")).toBe("/vi/tao-ma-vach");
  });
});
