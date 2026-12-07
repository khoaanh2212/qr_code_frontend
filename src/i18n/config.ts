/**
 * Locales and locale-aware paths. English lives at the root ("/login"); every other locale has a
 * prefix ("/vi/login"). Internally every route is under app/[lang]; src/proxy.ts rewrites
 * unprefixed URLs to "/en/..." and redirects "/en/..." to the unprefixed URL.
 *
 * Framework-free: used by the proxy, server components and client components alike.
 */

export const LOCALES = ["en", "vi", "es", "de", "fr", "pt"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** Native names, shown in the language switcher. */
export const LOCALE_NAMES: Record<Locale, string> = {
  en: "English",
  vi: "Tiếng Việt",
  es: "Español",
  de: "Deutsch",
  fr: "Français",
  pt: "Português",
};

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export interface SplitPath {
  locale: Locale;
  /** The path without the locale prefix; always starts with "/". */
  rest: string;
  /** Whether the path carried a locale prefix (including "/en"). */
  explicit: boolean;
}

/** Splits "/vi/login" into ("vi", "/login"). Unprefixed paths are English. */
export function splitLocale(pathname: string): SplitPath {
  const match = /^\/([^/]+)(\/.*)?$/.exec(pathname);
  if (match && isLocale(match[1])) {
    const rest = match[2] && match[2] !== "/" ? match[2] : "/";
    return { locale: match[1], rest: swapSlug(rest, REAL_SLUGS[match[1]]), explicit: true };
  }
  return { locale: DEFAULT_LOCALE, rest: pathname || "/", explicit: false };
}

/** The public URL of `path` (a site path starting with "/") in `locale`. */
export function localizePath(locale: Locale, path: string): string {
  if (locale === DEFAULT_LOCALE) return path;
  return path === "/" ? `/${locale}` : `/${locale}${swapSlug(path, LOCALIZED_SLUGS[locale])}`;
}

/**
 * Search-facing pages with a name in the visitor's language: "/vi/ma-qr-wifi" is the Vietnamese
 * URL of the page whose route is "/wifi-qr-code". Only the first path segment is translated; the
 * route folders stay English and src/proxy.ts maps between the two. Never rename a published
 * slug: links and search results point at it (a rename needs a permanent redirect).
 */
export const LOCALIZED_SLUGS: Partial<Record<Locale, Readonly<Record<string, string>>>> = {
  vi: {
    "url-qr-code": "ma-qr-link",
    "text-qr-code": "ma-qr-van-ban",
    "wifi-qr-code": "ma-qr-wifi",
    "vcard-qr-code": "ma-qr-vcard",
    "email-qr-code": "ma-qr-email",
    "sms-qr-code": "ma-qr-sms",
    "phone-qr-code": "ma-qr-so-dien-thoai",
    "gs1-qr-code": "ma-qr-gs1",
    "pdf-qr-code": "ma-qr-pdf",
    "menu-qr-code": "ma-qr-menu",
    "app-qr-code": "ma-qr-tai-ung-dung",
    "business-card-qr-code": "ma-qr-danh-thiep-dien-tu",
    "links-qr-code": "ma-qr-nhieu-link",
    "social-media-qr-code": "ma-qr-mang-xa-hoi",
    "coupon-qr-code": "ma-qr-phieu-giam-gia",
    "event-qr-code": "ma-qr-su-kien",
    "image-gallery-qr-code": "ma-qr-thu-vien-anh",
    "audio-qr-code": "ma-qr-am-thanh",
    "video-qr-code": "ma-qr-video",
    "business-qr-code": "ma-qr-doanh-nghiep",
    "feedback-qr-code": "ma-qr-gop-y",
    "rating-qr-code": "ma-qr-danh-gia",
    "barcode-generator": "tao-ma-vach",
    "qr-codes-for-restaurants": "ma-qr-cho-nha-hang",
    "qr-codes-for-retail": "ma-qr-cho-cua-hang",
    "qr-codes-for-real-estate": "ma-qr-cho-bat-dong-san",
  },
};

// The way back: localized slug -> route slug, per locale.
const REAL_SLUGS: Partial<Record<Locale, Readonly<Record<string, string>>>> = Object.fromEntries(
  Object.entries(LOCALIZED_SLUGS).map(([l, m]) => [l, Object.fromEntries(Object.entries(m).map(([a, b]) => [b, a]))]),
);

/** `path` with its first segment replaced through `map` when listed; query and hash kept. */
function swapSlug(path: string, map: Readonly<Record<string, string>> | undefined): string {
  const m = /^\/([^/?#]+)([\s\S]*)$/.exec(path);
  if (!m || !map || !Object.hasOwn(map, m[1])) return path;
  return `/${map[m[1]]}${m[2]}`;
}

/** Replaces "{name}" placeholders; unknown placeholders are left as they are. */
export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : whole,
  );
}
