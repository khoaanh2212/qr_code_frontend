// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { en } from "@/i18n/messages/en";
import { clearSignedIn, markSignedIn, SIGNED_IN_KEY } from "@/lib/session-hint";
import { AuthNav } from "./auth-nav";

const renderNav = () => render(<AuthNav locale="vi" login={en.nav.login} signup={en.nav.signup} dashboard={en.nav.dashboard} />);

beforeEach(() => localStorage.clear());
afterEach(() => cleanup());

describe("AuthNav (public pages' header)", () => {
  it("offers log in and sign up to a visitor who is not signed in", () => {
    renderNav();
    expect(screen.getByRole("link", { name: en.nav.login }).getAttribute("href")).toBe("/vi/login");
    expect(screen.getByRole("link", { name: en.nav.signup }).getAttribute("href")).toBe("/vi/register");
    expect(screen.queryByRole("link", { name: en.nav.dashboard })).toBeNull();
  });

  it("leads a signed-in visitor to the dashboard instead", () => {
    markSignedIn();
    renderNav();
    expect(screen.getByRole("link", { name: en.nav.dashboard }).getAttribute("href")).toBe("/vi/app");
    expect(screen.queryByRole("link", { name: en.nav.login })).toBeNull();
  });

  it("follows a login or logout in another tab", () => {
    renderNav();
    act(() => {
      localStorage.setItem(SIGNED_IN_KEY, "1");
      window.dispatchEvent(new StorageEvent("storage", { key: SIGNED_IN_KEY }));
    });
    expect(screen.getByRole("link", { name: en.nav.dashboard })).toBeTruthy();
    act(() => {
      clearSignedIn();
      window.dispatchEvent(new StorageEvent("storage", { key: SIGNED_IN_KEY }));
    });
    expect(screen.getByRole("link", { name: en.nav.login })).toBeTruthy();
  });
});
