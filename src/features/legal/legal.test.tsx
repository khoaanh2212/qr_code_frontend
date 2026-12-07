// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { COOKIE_NOTICE_KEY, COOKIE_NOTICE_SEEN_SCRIPT } from "./cookie-notice-seen";
import { LOCALES } from "@/i18n/config";
import { en } from "@/i18n/messages/en";
import { loadLegal } from "@/i18n/messages/legal";
import { CookieNotice } from "./cookie-notice";
import { LegalDocument } from "./legal-document";
import { LegalFooter } from "./legal-footer";

afterEach(() => {
  cleanup();
  localStorage.clear();
  delete document.documentElement.dataset.cookieNoticeSeen;
});

describe("legal pages", () => {
  it("draw every section with its anchor, the cookies section included", async () => {
    const legal = await loadLegal("en");
    render(<LegalDocument doc={legal.privacy} updated={en.legal.updated} />);
    expect(screen.getByRole("heading", { name: legal.privacy.title, level: 1 })).toBeTruthy();
    for (const s of legal.privacy.sections) {
      expect(screen.getByRole("heading", { name: s.heading, level: 2 }).closest("section")?.id).toBe(s.id);
    }
    expect(legal.privacy.sections.some((s) => s.id === "cookies")).toBe(true);
  });

  it("has the same sections in every language", async () => {
    const ids = (await loadLegal("en")).privacy.sections.map((s) => s.id);
    const termsIds = (await loadLegal("en")).terms.sections.map((s) => s.id);
    for (const locale of LOCALES) {
      const legal = await loadLegal(locale);
      expect(legal.privacy.sections.map((s) => s.id), locale).toEqual(ids);
      expect(legal.terms.sections.map((s) => s.id), locale).toEqual(termsIds);
    }
  });
});

describe("LegalFooter", () => {
  it("links the policy and the terms and names QR Code's trademark owner", () => {
    render(<LegalFooter t={en.legal} locale="vi" />);
    expect(screen.getByRole("link", { name: en.legal.privacyTitle }).getAttribute("href")).toBe("/vi/privacy");
    expect(screen.getByRole("link", { name: en.legal.termsTitle }).getAttribute("href")).toBe("/vi/terms");
    expect(screen.getByText(en.legal.trademark)).toBeTruthy();
  });
});

describe("CookieNotice", () => {
  it("tells a first visitor which cookies the site sets, and stays away once understood", async () => {
    const { unmount } = render(<CookieNotice t={en.legal.cookies} locale="vi" />);
    const notice = await screen.findByRole("region", { name: en.legal.cookies.title });
    expect(notice.textContent).toContain(en.legal.cookies.text);
    // A bar fixed to the bottom of the window, after QRCode Monkey's, above the app's own bars.
    expect(notice.className).toMatch(/(^|\s)fixed(\s|$)/);
    expect(notice.className).toMatch(/(^|\s)bottom-0(\s|$)/);
    expect(en.legal.cookies.accept).toBe("Got it");
    expect(screen.getByRole("link", { name: en.legal.cookies.more }).getAttribute("href")).toBe("/vi/privacy#cookies");
    // Its height is reserved while it shows (jsdom measures 0), and given back once understood.
    expect(document.documentElement.style.getPropertyValue("--cookie-bar-h")).toBe("0px");
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: en.legal.cookies.accept })));
    expect(screen.queryByRole("region", { name: en.legal.cookies.title })).toBeNull();
    expect(document.documentElement.style.getPropertyValue("--cookie-bar-h")).toBe("");
    unmount();
    render(<CookieNotice t={en.legal.cookies} locale="vi" />);
    await act(async () => {});
    expect(screen.queryByRole("region", { name: en.legal.cookies.title })).toBeNull();
  });

  // Drawn only after hydration, the notice pushed the whole page down (CLS 0.18 on mobile).
  it("is in the server HTML, so a first visit never shifts the page after load", () => {
    const html = renderToString(<CookieNotice t={en.legal.cookies} locale="vi" />);
    expect(html).toContain("data-cookie-notice");
    expect(html).toContain(en.legal.cookies.text);
  });

  it("is hidden before the first paint for a visitor who already understood it", () => {
    const run = () => new Function(COOKIE_NOTICE_SEEN_SCRIPT)();
    localStorage.removeItem(COOKIE_NOTICE_KEY);
    delete document.documentElement.dataset.cookieNoticeSeen;
    run();
    expect(document.documentElement.dataset.cookieNoticeSeen).toBeUndefined();
    localStorage.setItem(COOKIE_NOTICE_KEY, "ok");
    run();
    expect(document.documentElement.dataset.cookieNoticeSeen).toBe("");
    const css = readFileSync(join(process.cwd(), "src/styles/globals.css"), "utf8");
    expect(css).toMatch(/html\[data-cookie-notice-seen\] \[data-cookie-notice\]\s*\{\s*display: none;/);
  });
});

describe("translations", () => {
  // A bare "Learn more" link says nothing out of context (Lighthouse SEO link-text).
  it("name what the cookie notice's link leads to", async () => {
    const { loadMessages } = await import("@/i18n/messages");
    for (const locale of LOCALES) expect((await loadMessages(locale)).legal.cookies.more, locale).toMatch(/cookie/i);
  });

  it("keep every slot a sentence fills with a link or a date", async () => {
    const { loadMessages } = await import("@/i18n/messages");
    for (const locale of LOCALES) {
      const m = await loadMessages(locale);
      expect(m.auth.consentRegister, locale).toMatch(/\{terms\}.*\{privacy\}|\{privacy\}.*\{terms\}/);
      expect(m.auth.consentGoogle, locale).toMatch(/\{terms\}.*\{privacy\}|\{privacy\}.*\{terms\}/);
      expect(m.legal.updated, locale).toContain("{date}");
      const legal = await loadLegal(locale);
      expect(legal.privacy.sections.flatMap((s) => s.paragraphs).filter((p) => p.includes("{email}")), locale).toHaveLength(1);
    }
  });

  it("leave a slot nobody fills as written, and ignore inherited names", async () => {
    const { richText } = await import("./rich-text");
    render(<p data-testid="t">{richText("a {constructor} b {x}", {})}</p>);
    expect(screen.getByTestId("t").textContent).toBe("a {constructor} b {x}");
  });
});
