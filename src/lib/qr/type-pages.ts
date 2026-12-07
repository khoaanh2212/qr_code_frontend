import type { Messages } from "@/i18n/messages";

/**
 * Public per-type landing pages ("/wifi-qr-code"): one page per QR type, each opening the
 * generator on its type. Slugs are the English route names; a locale may show its own name in
 * the URL (LOCALIZED_SLUGS in src/i18n/config.ts: "/vi/ma-qr-wifi"). Neither may
 * change once published: a renamed slug needs a permanent redirect.
 */
export const TYPE_PAGES = [
  { slug: "url-qr-code", type: "url" },
  { slug: "text-qr-code", type: "text" },
  { slug: "wifi-qr-code", type: "wifi" },
  { slug: "vcard-qr-code", type: "vcard" },
  { slug: "email-qr-code", type: "email" },
  { slug: "sms-qr-code", type: "sms" },
  { slug: "phone-qr-code", type: "phone" },
  { slug: "gs1-qr-code", type: "gs1" },
] as const;

export type TypePage = (typeof TYPE_PAGES)[number];
export type TypePageType = TypePage["type"];

/** The page of `slug`, or undefined for anything that is not a published slug. */
export function typePageForSlug(slug: string): TypePage | undefined {
  return TYPE_PAGES.find((p) => p.slug === slug);
}

/** The unprefixed site path of a type's page; localize it with `localizePath`. */
export function typePagePath(type: TypePageType): string {
  const page = TYPE_PAGES.find((p) => p.type === type);
  return `/${page?.slug}`;
}

/**
 * Public pages for the hosted page types ("/pdf-qr-code"): the type's sample and the way to make
 * one (it needs a free account), with its guide. Same slug rules as TYPE_PAGES. `page` is the
 * page type of the API (`GET /v1/page-types`).
 */
export const HOSTED_PAGES = [
  { slug: "pdf-qr-code", page: "pdf" },
  { slug: "menu-qr-code", page: "menu" },
  { slug: "app-qr-code", page: "app" },
  { slug: "business-card-qr-code", page: "contact" },
  { slug: "links-qr-code", page: "links" },
  { slug: "social-media-qr-code", page: "social" },
  { slug: "coupon-qr-code", page: "coupon" },
  { slug: "event-qr-code", page: "event" },
  { slug: "image-gallery-qr-code", page: "images" },
  { slug: "audio-qr-code", page: "audio" },
  { slug: "video-qr-code", page: "video" },
  { slug: "business-qr-code", page: "business" },
  { slug: "feedback-qr-code", page: "feedback" },
  { slug: "rating-qr-code", page: "rating" },
] as const;

export type HostedPageType = (typeof HOSTED_PAGES)[number]["page"];

/** The unprefixed site path of a hosted page type's page; localize it with `localizePath`. */
export function hostedPagePath(page: HostedPageType): string {
  return `/${HOSTED_PAGES.find((p) => p.page === page)?.slug}`;
}

/** Every public per-type path: the QR types', then the hosted page types'. */
export const QR_PAGE_PATHS = [...TYPE_PAGES, ...HOSTED_PAGES].map((p) => `/${p.slug}`);

// Shared by the per-type links and the site footer (components cannot import features).
export type QrPageWords = Pick<Messages, "typePages" | "hostedPages">;

/** Every per-type page with its anchor text: the QR types', then the hosted page types'. */
export function qrPageLinks(t: QrPageWords): { path: string; label: string }[] {
  return [
    ...TYPE_PAGES.map(({ slug, type }) => ({ path: `/${slug}`, label: t.typePages.pages[type].linkLabel })),
    ...HOSTED_PAGES.map(({ slug, page }) => ({ path: `/${slug}`, label: t.hostedPages.pages[page].linkLabel })),
  ];
}
