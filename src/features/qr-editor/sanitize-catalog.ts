import type { QrCatalog } from "@/lib/qr/types";

const NAME = /^[a-z][a-z0-9_]{0,31}$/;

// qr-code-generator.com's order: Website, a business card, Text, Wi-Fi first; the rest after,
// and a type this list does not know last, in the API's order (the API may add one first).
const ORDER = ["url", "vcard", "text", "wifi", "email", "sms", "phone", "social", "gs1"];
const rank = (type: string) => (ORDER.includes(type) ? ORDER.indexOf(type) : ORDER.length);

/**
 * Keeps only well-formed type and field names: they become element ids, download file names
 * and translation keys. Types come in the reference's order, so the tabs and the default (the
 * first type) agree. Plain module: the browser hook and the prerender loader both use it.
 */
export function sanitizeCatalog(catalog: QrCatalog): QrCatalog {
  return {
    ...catalog,
    types: catalog.types
      .filter((t) => NAME.test(t.type))
      .map((t) => ({ ...t, fields: t.fields.filter((f) => NAME.test(f.name)) }))
      .sort((a, b) => rank(a.type) - rank(b.type)),
  };
}
