// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { en } from "@/i18n/messages/en";
import { SiteFooter } from "@/components/site-footer";
import { TypeLinks } from "./type-links";

afterEach(cleanup);

describe("TypeLinks", () => {
  it("links every type page in the current language, with the type's search phrase as anchor", () => {
    render(<TypeLinks locale="vi" t={en} />);
    expect(screen.getAllByRole("link")).toHaveLength(22);
    expect(screen.getByRole("link", { name: "Wi-Fi QR code" }).getAttribute("href")).toBe("/vi/ma-qr-wifi");
    expect(screen.getByRole("link", { name: "PDF QR code" }).getAttribute("href")).toBe("/vi/ma-qr-pdf");
  });

  it("marks the page being viewed instead of linking it to itself", () => {
    render(<TypeLinks locale="en" t={en} current="/wifi-qr-code" />);
    expect(screen.queryByRole("link", { name: "Wi-Fi QR code" })).toBeNull();
    expect(screen.getByText("Wi-Fi QR code").closest("[aria-current='page']")).toBeTruthy();
    expect(screen.getByRole("link", { name: "vCard QR code" }).getAttribute("href")).toBe("/vcard-qr-code");
  });
});

describe("TypeLinks with the site footer on one page", () => {
  it("exposes a single navigation landmark for the type links", () => {
    render(
      <>
        <TypeLinks locale="en" t={en} current="/sms-qr-code" />
        <SiteFooter locale="en" t={en} />
      </>,
    );
    expect(screen.getAllByRole("navigation")).toHaveLength(1);
    expect(screen.getByRole("region", { name: en.typePages.allTypes })).toBeTruthy();
  });
});

describe("SiteFooter type links", () => {
  it("lists every type page under its own labelled navigation", () => {
    render(<SiteFooter locale="de" t={en} />);
    const nav = screen.getByRole("navigation", { name: en.typePages.allTypes });
    const links = within(nav).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      "/de/url-qr-code",
      "/de/text-qr-code",
      "/de/wifi-qr-code",
      "/de/vcard-qr-code",
      "/de/email-qr-code",
      "/de/sms-qr-code",
      "/de/phone-qr-code",
      "/de/gs1-qr-code",
      "/de/pdf-qr-code",
      "/de/menu-qr-code",
      "/de/app-qr-code",
      "/de/business-card-qr-code",
      "/de/links-qr-code",
      "/de/social-media-qr-code",
      "/de/coupon-qr-code",
      "/de/event-qr-code",
      "/de/image-gallery-qr-code",
      "/de/audio-qr-code",
      "/de/video-qr-code",
      "/de/business-qr-code",
      "/de/feedback-qr-code",
      "/de/rating-qr-code",
    ]);
  });
});
