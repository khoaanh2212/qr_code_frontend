// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { en } from "@/i18n/messages/en";
import { ApiError, publicApi, sessionApi } from "@/lib/api";
import type { MockInstance } from "vitest";
import type { QrCatalog } from "@/lib/qr/types";
import { QrEditor } from "./qr-editor";

vi.mock("next/navigation", () => ({ usePathname: () => "/vi/url-qr-code" }));

const t = en.generator;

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

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.spyOn(publicApi, "request").mockResolvedValue(catalog);
  blob = vi.spyOn(publicApi, "requestBlob").mockResolvedValue(new Blob(["png"], { type: "image/png" }));
  vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: vi.fn(() => "blob:preview"), revokeObjectURL: vi.fn() }));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** The Wi-Fi type card (an icon card is also labelled "Wi-Fi"). */
const wifiType = async () => within(await screen.findByRole("group", { name: t.typesLabel })).getByLabelText(t.types.wifi);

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
      await vi.advanceTimersByTimeAsync(3100);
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

  it("shows an example in every field, and cycles the website examples while the field is empty", async () => {
    render(<QrEditor t={t} locale="en" />);
    const url = await screen.findByLabelText(/Website address/);
    expect(url.getAttribute("placeholder")).toBe(t.urlExamples[0]);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3100);
    });
    expect(url.getAttribute("placeholder")).toBe(t.urlExamples[1]);
    fireEvent.click(await wifiType());
    expect(screen.getByLabelText(new RegExp(t.fields.wifi.ssid.label.replace(/[()]/g, "\\$&"))).getAttribute("placeholder")).toBe(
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
    expect(screen.getByRole("group", { name: t.typesLabel })).toBeTruthy();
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

  it("tracks a website's scans like the reference: Download stays, and a visitor is asked to sign up with the code in view", async () => {
    render(<QrEditor t={t} locale="vi" />);
    const input = await screen.findByLabelText(/Website address/);
    fireEvent.change(input, { target: { value: "https://example.com/menu" } });
    await settle();
    const track = screen.getByRole("switch", { name: t.trackScans });
    expect(track.getAttribute("aria-checked")).toBe("false");

    fireEvent.click(track);
    expect(track.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: /Download/ }));
    // The generator gives way to the sign-up prompt, the code still in view.
    expect(screen.getByRole("heading", { name: t.signupPrompt.title })).toBeTruthy();
    expect(screen.queryByLabelText(/Website address/)).toBeNull();
    expect(screen.getByText("https://example.com/menu")).toBeTruthy();
    const back = encodeURIComponent("/vi/app/codes/new");
    expect(screen.getByRole("link", { name: t.signupPrompt.signup }).getAttribute("href")).toBe(`/vi/register?return_to=${back}`);
    expect(screen.getByRole("link", { name: t.signupPrompt.login }).getAttribute("href")).toBe(`/vi/login?return_to=${back}`);
    expect(JSON.parse(sessionStorage.getItem("proofqr:dynamic-handoff") ?? "{}")).toEqual({
      auto: true,
      url: "https://example.com/menu",
      fg: "#000000",
      bg: "#ffffff",
      style: {
        module: "square",
        eyeFrames: ["square", "square", "square"],
        eyeBalls: ["square", "square", "square"],
        eyeColor: "",
        eyeBallColor: "",
        frame: "none",
        frameText: "",
        frameColor: "",
        gradient: "",
        fg2: "#0b72d9",
        gradientAngle: 0,
        transparent: false,
        logoIcon: "",
      },
    });

    // Back to the generator, as it was, and no hand-off left to create a code later.
    fireEvent.click(screen.getByRole("button", { name: t.signupPrompt.back }));
    expect(sessionStorage.getItem("proofqr:dynamic-handoff")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /Download/ }));
    expect((screen.getByLabelText(/Website address/) as HTMLInputElement).value).toBe("https://example.com/menu");
    expect(screen.getByRole("switch", { name: t.trackScans }).getAttribute("aria-checked")).toBe("true");
  });

  it("makes a signed-in visitor's tracked code straight away, in the dashboard", async () => {
    localStorage.setItem("proofqr:signed-in", "1");
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    try {
      render(<QrEditor t={t} locale="en" />);
      fireEvent.change(await screen.findByLabelText(/Website address/), { target: { value: "https://example.com/menu" } });
      await settle();
      fireEvent.click(screen.getByRole("switch", { name: t.trackScans }));
      fireEvent.click(screen.getByRole("button", { name: /Download/ }));
      expect(assign).toHaveBeenCalledWith("/app/codes/new");
      expect(screen.queryByRole("heading", { name: t.signupPrompt.title })).toBeNull();
      expect(JSON.parse(sessionStorage.getItem("proofqr:dynamic-handoff") ?? "{}")).toMatchObject({ auto: true, url: "https://example.com/menu" });
    } finally {
      vi.unstubAllGlobals();
      localStorage.clear();
      sessionStorage.clear();
    }
  });

  it("starts every type with scan tracking off, and toggles from its label too", async () => {
    render(<QrEditor t={t} locale="en" />);
    await screen.findByLabelText(/Website address/);
    fireEvent.click(screen.getByText(t.trackScans));
    expect(screen.getByRole("switch", { name: t.trackScans }).getAttribute("aria-checked")).toBe("true");
    fireEvent.click(await wifiType());
    fireEvent.click(within(screen.getByRole("group", { name: t.typesLabel })).getByLabelText(t.types.url));
    expect(screen.getByRole("switch", { name: t.trackScans }).getAttribute("aria-checked")).toBe("false");
  });

  it("offers no scan tracking for types a dynamic code cannot lead to", async () => {
    render(<QrEditor t={t} locale="en" />);
    await screen.findByLabelText(/Website address/);
    fireEvent.click(await wifiType());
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
    render(<QrEditor t={t} locale="en" initialType="social" />);
    fireEvent.change(await screen.findByLabelText(new RegExp(t.fields.social.username.label)), { target: { value: "@proofqr" } });
    fireEvent.click(screen.getByRole("switch", { name: t.trackScans }));
    await settle();
    fireEvent.click(screen.getByRole("button", { name: /Download/ }));
    expect(JSON.parse(sessionStorage.getItem("proofqr:dynamic-handoff") ?? "{}").url).toBe("https://www.instagram.com/proofqr/");
    sessionStorage.clear();
  });

  it("offers only the free static types: hosted pages have their own pages, not tabs here", async () => {
    render(<QrEditor t={t} locale="en" />);
    const group = within(await screen.findByRole("group", { name: t.typesLabel }));
    expect(group.getAllByRole("radio").map((r) => (r as HTMLInputElement).value)).toEqual(catalog.types.map((x) => x.type));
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
    render(<QrEditor t={t} locale="en" />);
    fireEvent.click(await wifiType());
    fireEvent.change(screen.getByLabelText(/Network name/), { target: { value: "Office" } });
    const pw = screen.getByLabelText(/Password/);
    fireEvent.change(pw, { target: { value: "short" } });
    fireEvent.blur(pw);
    await settle();
    expect(blob).not.toHaveBeenCalled();
    expect(screen.getByText(t.validation.wpa)).toBeTruthy();
  });

  it("posts Wi-Fi content and hides the password of an open network", async () => {
    render(<QrEditor t={t} locale="en" />);
    fireEvent.click(await wifiType());
    fireEvent.change(screen.getByLabelText(/Network name/), { target: { value: "Cafe" } });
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
    render(<QrEditor t={t} locale="en" initialType="wifi" />);
    expect(await screen.findByLabelText(/Network name/)).toBeTruthy();
    expect(((await wifiType()) as HTMLInputElement).checked).toBe(true);
    // The other types stay one click away.
    fireEvent.click(screen.getByLabelText("Website"));
    expect(screen.getByLabelText(/Website address/)).toBeTruthy();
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
    render(<QrEditor t={t} locale="vi" />);
    expect(screen.queryByRole("link", { name: t.barcodeLink })).toBeNull();
    fireEvent.click(within(await screen.findByRole("group", { name: t.typesLabel })).getByLabelText(t.types.gs1));
    expect(screen.getByRole("link", { name: t.barcodeLink }).getAttribute("href")).toBe("/vi/barcode-generator");
  });
});
