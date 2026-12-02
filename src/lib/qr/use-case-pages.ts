/**
 * Industry pages ("/qr-codes-for-restaurants"): hubs that show which codes help in one line of
 * business and link to the page that makes each one. Industries, not single uses: a single use
 * (a menu, a business card) already has its type page, and a second page for it would compete
 * with that one in search. Slugs follow TYPE_PAGES' rules (English routes, LOCALIZED_SLUGS for other languages, never renamed).
 * `ideas` are the four pages the hub links, in the order of the page's idea1..idea4 words.
 * Naming: data is "use case" (USE_CASE_PAGES, the useCasePages messages); functions say
 * "industry" (industryPagePath) because react-hooks lint treats any `use…` function as a hook.
 */
export const USE_CASE_PAGES = [
  {
    slug: "qr-codes-for-restaurants",
    key: "restaurants",
    ideas: ["/menu-qr-code", "/wifi-qr-code", "/rating-qr-code", "/feedback-qr-code"],
  },
  {
    slug: "qr-codes-for-retail",
    key: "retail",
    ideas: ["/barcode-generator", "/video-qr-code", "/coupon-qr-code", "/business-qr-code"],
  },
  {
    slug: "qr-codes-for-real-estate",
    key: "realEstate",
    ideas: ["/image-gallery-qr-code", "/video-qr-code", "/business-card-qr-code", "/pdf-qr-code"],
  },
] as const;

export type UseCase = (typeof USE_CASE_PAGES)[number]["key"];

export const USE_CASE_PATHS = USE_CASE_PAGES.map((p) => `/${p.slug}`);

/** The unprefixed site path of an industry page; localize it with `localizePath`. */
export function industryPagePath(key: UseCase): string {
  return `/${USE_CASE_PAGES.find((p) => p.key === key)?.slug}`;
}
