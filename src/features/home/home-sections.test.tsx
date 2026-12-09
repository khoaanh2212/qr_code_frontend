// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { localizePath } from "@/i18n/config";
import { en } from "@/i18n/messages/en";
import { CtaBand, HeroBand, HomeHero, QrBasics, UseCases } from "./home-sections";

afterEach(cleanup);
const t = en.home;

describe("home sections", () => {
  it("titles the page once and keeps the generator inside the hero, with three promises", () => {
    render(
      <HomeHero t={t}>
        <p>generator</p>
      </HomeHero>,
    );
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByText("generator")).toBeTruthy();
    for (const p of Object.values(t.promises)) expect(screen.getByText(p)).toBeTruthy();
  });

  it("draws the Navy band with its cover art behind any page's title and generator", () => {
    render(
      <HeroBand labelledBy="page-title">
        <h1 id="page-title">QR code for a link</h1>
      </HeroBand>,
    );
    const band = screen.getByRole("region", { name: "QR code for a link" });
    // The site header sits on the band while the page is at its top (globals.css, .hero-band).
    expect(band.classList.contains("hero-band")).toBe(true);
    expect(band.querySelector('svg[aria-hidden="true"]')).toBeTruthy();
    // overflow-hidden would make the band a scroll container and stop the sticky preview inside it.
    expect(band.classList.contains("overflow-clip")).toBe(true);
    expect(band.classList.contains("overflow-hidden")).toBe(false);
  });

  it("leads each use case to its page in the visitor's language", () => {
    render(<UseCases t={t} locale="vi" />);
    expect(screen.getByRole("link", { name: new RegExp(t.useCases.menus.title) }).getAttribute("href")).toBe("/vi/ma-qr-menu");
    expect(screen.getAllByRole("link")).toHaveLength(6);
  });

  it("answers the basics with the first answer open", () => {
    render(<QrBasics t={t} />);
    const details = document.querySelectorAll("details");
    expect(details).toHaveLength(3);
    expect(details[0].open).toBe(true);
    expect(screen.getByText(t.basics.a3)).toBeTruthy();
  });

  it("sends the call to action to the plans (dynamic codes are paid)", () => {
    render(<CtaBand t={t} locale="de" />);
    expect(screen.getByRole("link", { name: t.cta.button }).getAttribute("href")).toBe(localizePath("de", "/pricing"));
  });
});
