import type { RenderRequest } from "@/lib/qr/render-request";
import type { QrData, QrFormat, QrType } from "@/lib/qr/types";

export type Symbology = "ean13" | "upca" | "gs1-128";
export const SYMBOLOGIES: readonly Symbology[] = ["ean13", "upca", "gs1-128"];

/** The smallest EAN-13/UPC-A width the API takes; GS1-128 may need more (the API says how much). */
export const BARCODE_SIZE_MIN = 226;

/**
 * The fields of each symbology, shaped like a QR type so the generator's field components and
 * texts serve them: GS1-128 takes the `gs1` QR type's fields (and their translations).
 */
export const BARCODE_FIELDS: Record<Symbology, QrType> = {
  ean13: { type: "ean13", fields: [{ name: "data", required: true, max_length: 13 }] },
  upca: { type: "upca", fields: [{ name: "data", required: true, max_length: 12 }] },
  "gs1-128": {
    type: "gs1",
    fields: [
      { name: "gtin", required: true, max_length: 14 },
      { name: "batch", required: false, max_length: 20 },
      { name: "serial", required: false, max_length: 20 },
      { name: "expiry", required: false, max_length: 10 },
    ],
  },
};

const GS1_TEXT = /^[A-Za-z0-9!"%&'()*+,\-./:;<=>?_]{1,20}$/;

/** Client-side hints only (the API checks the check digits and stays the authority). */
const RULES: Record<string, RegExp> = {
  "ean13.data": /^\d{12,13}$/,
  "upca.data": /^\d{11,12}$/,
  "gs1-128.gtin": /^(\d{8}|\d{12,14})$/,
  "gs1-128.batch": GS1_TEXT,
  "gs1-128.serial": GS1_TEXT,
  "gs1-128.expiry": /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/,
};

/** The filled fields, in the symbology's field order. */
function filled(symbology: Symbology, data: QrData): [string, string][] {
  return BARCODE_FIELDS[symbology].fields
    .map((f): [string, string] => [f.name, (data[f.name] ?? "").trim()])
    .filter(([, v]) => v !== "");
}

/** Names of filled fields that cannot be right. */
export function barcodeProblems(symbology: Symbology, data: QrData): string[] {
  return filled(symbology, data)
    .filter(([name, v]) => !RULES[`${symbology}.${name}`]?.test(v))
    .map(([name]) => name);
}

/**
 * The render call: always a GET (nothing here is personal, and GETs are cached at the CDN). The
 * preview leaves `size` out, so the API picks 512 px or the symbol's minimum.
 */
export function barcodeRequest(symbology: Symbology, data: QrData, format: QrFormat, size?: number): RenderRequest {
  const q = new URLSearchParams({ type: symbology, format });
  for (const [k, v] of filled(symbology, data)) q.append(k, v);
  if (size !== undefined) q.append("size", String(size));
  return { method: "GET", path: `/v1/barcode/render?${q.toString()}` };
}
