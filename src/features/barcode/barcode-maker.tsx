"use client";

import { useMemo, useState } from "react";
import { format } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { ContentFields, fieldText, lookup } from "@/features/qr-editor/fields";
import { PreviewPanel, type Blocker } from "@/features/qr-editor/preview-panel";
import { PILL } from "@/features/qr-editor/type-picker";
import { useRenderPreview } from "@/features/qr-editor/use-render";
import { missingRequired, requestKey } from "@/lib/qr/render-request";
import type { QrData } from "@/lib/qr/types";
import { BARCODE_FIELDS, BARCODE_SIZE_MIN, SYMBOLOGIES, barcodeProblems, barcodeRequest, type Symbology } from "./request";

const FORMATS = ["png", "svg"] as const;
/** A barcode has no design: no format is ruled out by a transparent background or a logo. */
const NO_DESIGN = { transparent: false, logo: undefined };

/**
 * The barcode generator (backend PLAN item 44d): pick EAN-13, UPC-A or GS1-128, fill in its
 * fields, see the barcode and download it. Built from the QR generator's pieces: the type pills,
 * the field components (GS1-128 reuses the `gs1` QR type's fields and texts), the live preview
 * and the download controls. Session-free: renders go through `publicApi`.
 */
export function BarcodeMaker({ t, b }: { t: Messages["generator"]; b: Messages["barcode"] }) {
  const [symbology, setSymbology] = useState<Symbology>("ean13");
  const [dataBySymbology, setDataBySymbology] = useState<Partial<Record<Symbology, QrData>>>({});
  const [touched, setTouched] = useState<Record<string, true>>({});

  const fields = BARCODE_FIELDS[symbology];
  const data = useMemo(() => dataBySymbology[symbology] ?? {}, [dataBySymbology, symbology]);
  const missing = missingRequired(fields, data);
  const problems = barcodeProblems(symbology, data);
  const ready = missing.length === 0 && problems.length === 0;

  const request = useMemo(() => (ready ? barcodeRequest(symbology, data, "png") : null), [ready, symbology, data]);
  const key = request ? requestKey(request) : null;
  const preview = useRenderPreview(request, key, symbology);

  // The API's field error lands at its field; one it names outside the form blocks the code.
  const serverField = preview.error?.code === "validation_error" ? preview.error.field : undefined;
  const serverFormField = fields.fields.some((f) => f.name === serverField) ? serverField : undefined;
  const errorFor = (name: string) => lookup<string>(b.errors, name) ?? t.validation.invalid;
  const fieldErrors: Record<string, string> = {};
  for (const name of missing) if (touched[`${symbology}.${name}`]) fieldErrors[name] = t.validation.required;
  for (const name of problems) if (touched[`${symbology}.${name}`]) fieldErrors[name] = errorFor(name);
  if (serverFormField) fieldErrors[serverFormField] = errorFor(serverFormField);

  const invalidName = problems[0] ?? serverFormField;
  let blocker: Blocker = null;
  if (missing.length > 0) blocker = "incomplete";
  else if (invalidName || serverField) blocker = "invalid";
  const invalidField = fields.fields.find((f) => f.name === invalidName);

  const number = (symbology === "gs1-128" ? data.gtin : data.data)?.trim() ?? "";
  const previewText = useMemo(
    () => ({
      ...t,
      preview: { ...t.preview, ...b.preview, alt: format(b.alt, { symbology: b.symbologies[symbology], number }) },
    }),
    [t, b, symbology, number],
  );

  const setField = (name: string, value: string) =>
    setDataBySymbology((prev) => ({ ...prev, [symbology]: { ...prev[symbology], [name]: value } }));

  return (
    // The QR generator's layout: the type row, the content card, the sticky preview beside it.
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-x-8">
      <fieldset className="min-w-0 lg:col-span-2">
        <legend className="sr-only">{b.symbology}</legend>
        <div className="flex flex-wrap gap-2">
          {SYMBOLOGIES.map((s) => (
            <label key={s} className={PILL}>
              <input
                type="radio"
                name="barcode-type"
                value={s}
                checked={symbology === s}
                onChange={() => setSymbology(s)}
                className="sr-only"
              />
              <span>{b.symbologies[s]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <section aria-labelledby="barcode-content" className="min-w-0 rounded-lg border border-border bg-surface">
        <h2 id="barcode-content" className="border-b border-border px-4 py-3 text-lg font-semibold sm:px-5">
          {t.sections.content}
        </h2>
        <div className="px-4 py-5 sm:px-5">
          <ContentFields
            t={t}
            qrType={fields}
            data={data}
            errors={fieldErrors}
            onChange={setField}
            onBlur={(name) => setTouched((prev) => ({ ...prev, [`${symbology}.${name}`]: true }))}
          />
        </div>
      </section>

      <aside className="rounded-lg border border-border bg-background p-5 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:col-start-2 lg:row-span-2 lg:row-start-2">
        <PreviewPanel
          t={previewText}
          preview={preview}
          blocker={blocker}
          invalidLabel={invalidField ? fieldText(t, fields.type, invalidField).label : undefined}
          contentKey={key ?? blocker ?? ""}
          filename={`${symbology}-${number}`}
          design={NO_DESIGN}
          buildDownload={(fmt, size) => barcodeRequest(symbology, data, fmt, size)}
          formats={FORMATS}
          sizeMin={BARCODE_SIZE_MIN}
          linear
        />
      </aside>
    </div>
  );
}
