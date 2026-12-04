"use client";

import { Download, FileUp } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { FormAlert, Notice, TextLink } from "@/components/form/form-bits";
import { Button } from "@/components/ui/button";
import { PlanLink } from "@/features/account/plan-link";
import { isFreePlan, UpgradePrompt } from "@/features/account/upgrade-prompt";
import { Captcha, type CaptchaConfig } from "@/features/auth/captcha";
import type { AuthMessages } from "@/features/auth/form-rules";
import { redirectToLogin, useWorkspace } from "@/features/auth/require-session";
import { localizePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { plural } from "@/i18n/plural";
import { ApiError } from "@/lib/api";
import { commonErrorMessage, toApiError } from "@/lib/api/common-errors";
import type { CodeImportResult, ImportInvalid, ImportRowProblem } from "@/lib/api/types";
import { saveBlob } from "@/lib/browser/download";
import { importCodes, importDownload } from "../api";
import { codeFailure } from "../errors";

type T = Messages["codes"];

/** The API's limit on the file; checked here too so a wrong file is said before any upload. */
const MAX_BYTES = 2 * 1024 * 1024;
const COLUMNS = ["name", "target_url", "fg", "bg", "module", "eye", "frame", "frame_text"] as const;
const REQUIRED = new Set<string>(["name", "target_url"]);
/** Served from public/ (outside the locale routes, see the proxy's matcher). */
const TEMPLATE_HREF = "/downloads/codes-import.csv";

type Failure = { message: string; limit?: boolean };
type Outcome = { kind: "done"; result: CodeImportResult } | ({ kind: "invalid" } & ImportInvalid) | null;

/** Why a picked file cannot be sent, or null. The API checks again and has the last word. */
function fileProblem(file: File | null, e: T["imports"]["errors"]): string | null {
  if (!file) return e.missing;
  if (!file.name.toLowerCase().endsWith(".csv")) return e.notCsv;
  if (file.size > MAX_BYTES) return e.tooBig;
  return null;
}

/**
 * "Import from CSV" (backend PLAN item 43c): the template and its rules, a file and the captcha,
 * then either the created codes with their downloads, or the refused rows (nothing is created).
 */
export function CodeImport({ t, auth, locale, captcha }: { t: T; auth: AuthMessages; locale: Locale; captcha: CaptchaConfig }) {
  const m = t.imports;
  const workspace = useWorkspace();
  const [file, setFile] = useState<File | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [reset, setReset] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [downloadError, setDownloadError] = useState<string | undefined>();
  const [downloading, setDownloading] = useState<"csv" | "png" | "svg" | null>(null);
  // A new key empties the file input: picking the same (fixed) file again then fires change.
  const [inputKey, setInputKey] = useState(0);
  const ids = { input: useId(), file: useId(), rules: useId(), invalid: useId() };
  const invalidRef = useRef<HTMLHeadingElement>(null);
  // The refused rows replace nothing on screen: focus moves to them so they are read out.
  useEffect(() => {
    if (outcome?.kind === "invalid") invalidRef.current?.focus();
  }, [outcome]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!workspace || busy) return;
    const problem = fileProblem(file, m.errors);
    if (problem || !file) return setFailure({ message: problem ?? m.errors.missing });
    if (!token) return setFailure({ message: auth.errors.captchaRequired });
    setBusy(true);
    setFailure(null);
    setOutcome(null);
    try {
      setOutcome({ kind: "done", result: await importCodes(workspace.id, file, token) });
      // Done: the same file must not be sent twice, and the spent token is replaced.
      setFile(null);
      setDownloadError(undefined);
      setInputKey((n) => n + 1);
      setReset((n) => n + 1);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return redirectToLogin();
      setFailure(importFailure(err));
      // A token is good for one request: the next try needs a new one.
      setReset((n) => n + 1);
      setInputKey((n) => n + 1);
    } finally {
      setBusy(false);
    }
  }

  function importFailure(err: unknown): Failure | null {
    if (!(err instanceof ApiError)) return { message: t.errors.generic };
    const body = err.data as Partial<ImportInvalid> | undefined;
    if (err.code === "import_invalid" && Array.isArray(body?.rows)) {
      // Only well-formed rows are drawn: the body is the server's, but never trusted to render.
      const rows = body.rows.filter(
        (r): r is ImportRowProblem => typeof r?.row === "number" && typeof r.field === "string" && typeof r.message === "string",
      );
      setOutcome({ kind: "invalid", rows, truncated: body.truncated === true });
      return null;
    }
    if (err.code === "code_limit_reached") return { message: m.errors.limit, limit: true };
    if (err.code === "payload_too_large") return { message: m.errors.tooBig };
    // The API's reason is specific (a column, the row count, a separator): shown below in English.
    if (err.code === "validation_error" && err.field === "file") return { message: `${m.errors.file} ${err.message}` };
    return { message: codeFailure(err, t, auth).message };
  }

  async function download(what: "csv" | "png" | "svg", importId: string) {
    if (!workspace || downloading) return;
    setDownloadError(undefined);
    setDownloading(what);
    try {
      const name = what === "csv" ? `proofqr-import-${importId}.csv` : `proofqr-import-${importId}-${what}.zip`;
      saveBlob(await importDownload(workspace.id, importId, what), name);
    } catch (err) {
      const e = toApiError(err);
      if (e.status === 401) return redirectToLogin();
      setDownloadError(commonErrorMessage(e, t.folders.errors) ?? t.list.downloadFailed);
    } finally {
      setDownloading(null);
    }
  }

  const listHref = localizePath(locale, "/app");
  if (isFreePlan(workspace)) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 lg:px-8">
        <TextLink href={listHref}>← {t.back}</TextLink>
        <h1 className="text-2xl font-semibold text-balance">{m.title}</h1>
        <UpgradePrompt t={t.upgrade} locale={locale} />
      </div>
    );
  }
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-6 lg:px-8">
      <div className="flex flex-col gap-3">
        <TextLink href={listHref}>← {t.back}</TextLink>
        <header className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold text-balance">{m.title}</h1>
          <p className="max-w-prose text-sm text-pretty text-muted">{m.intro}</p>
        </header>
      </div>

      <section aria-labelledby={ids.rules} className="flex flex-col gap-4">
        <h2 id={ids.rules} className="text-lg font-semibold">
          {m.prepareTitle}
        </h2>
        <p className="max-w-prose text-sm text-pretty">{m.templateHelp}</p>
        <a
          href={TEMPLATE_HREF}
          download
          className="inline-flex min-h-11 w-fit items-center gap-2 rounded-md border border-control bg-surface px-3 text-sm font-medium hover:bg-foreground/5"
        >
          <Download aria-hidden="true" className="size-4" />
          {m.template}
        </a>
        <div className="overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">{m.columnsCaption}</caption>
            <thead className="border-b border-border text-muted">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">{m.columnHead}</th>
                <th scope="col" className="px-4 py-2 font-medium">{m.requiredHead}</th>
                <th scope="col" className="px-4 py-2 font-medium">{m.meaningHead}</th>
              </tr>
            </thead>
            <tbody>
              {COLUMNS.map((c) => (
                <tr key={c} className="border-b border-border last:border-0">
                  <th scope="row" className="px-4 py-2 font-mono text-xs font-normal whitespace-nowrap">{c}</th>
                  <td className="px-4 py-2">{REQUIRED.has(c) ? m.yes : m.no}</td>
                  <td className="min-w-48 px-4 py-2 text-pretty">{m.columns[c]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="max-w-prose text-sm text-pretty text-muted">{m.limits}</p>
      </section>

      <form noValidate onSubmit={(e) => void submit(e)} aria-labelledby={ids.file} className="flex flex-col gap-4">
        <h2 id={ids.file} className="text-lg font-semibold">
          {m.uploadTitle}
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          {/* The label is the button; the native input stays reachable by keyboard. */}
          <label className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-md border border-control bg-surface px-3 text-sm font-medium hover:bg-foreground/5 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
            <FileUp aria-hidden="true" className="size-4" />
            {m.choose}
            <input
              key={inputKey}
              id={ids.input}
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setFailure(null);
                setOutcome(null);
              }}
            />
          </label>
          <span className="min-w-0 truncate text-sm text-muted">{file ? file.name : m.noFile}</span>
        </div>
        <div className="max-w-xl">
          <Captcha
            config={captcha}
            locale={locale}
            labels={{ label: auth.captchaLabel, loadFailed: auth.captchaLoadFailed, retry: auth.retry }}
            resetSignal={reset}
            onToken={setToken}
          />
        </div>
        <Button type="submit" busy={busy} className="w-fit">
          {m.submit}
        </Button>
        <span role="status" className="sr-only">
          {busy ? m.importing : ""}
        </span>
        <FormAlert message={failure?.message} />
        {failure?.limit && <PlanLink label={t.errors.limitLink} />}
      </form>

      {outcome?.kind === "done" && (
        <Notice tone="success" title={plural(locale, m.done, outcome.result.import.row_count)}>
          <p>{m.doneIntro}</p>
          <div className="flex flex-wrap gap-3">
            {(["csv", "png", "svg"] as const).map((what) => (
              <Button key={what} variant="secondary" busy={downloading === what} onClick={() => void download(what, outcome.result.import.id)}>
                <Download aria-hidden="true" className="size-4" />
                {{ csv: m.downloadCsv, png: m.downloadPng, svg: m.downloadSvg }[what]}
              </Button>
            ))}
          </div>
          <span role="status" className="sr-only">
            {downloading ? m.preparing : ""}
          </span>
          <FormAlert message={downloadError} />
          <TextLink href={listHref}>{m.backToList}</TextLink>
        </Notice>
      )}

      {outcome?.kind === "invalid" && (
        <section aria-labelledby={ids.invalid} className="flex flex-col gap-3 rounded-lg border border-danger/50 bg-surface p-5">
          <h2 id={ids.invalid} ref={invalidRef} tabIndex={-1} className="text-lg font-semibold outline-none">
            {m.invalidTitle}
          </h2>
          <p className="text-sm text-pretty">{m.invalidIntro}</p>
          <div className="overflow-x-auto">
            <table aria-labelledby={ids.invalid} className="w-full text-left text-sm">
              <thead className="border-b border-border text-muted">
                <tr>
                  <th scope="col" className="py-2 pr-4 font-medium">{m.rowHead}</th>
                  <th scope="col" className="py-2 pr-4 font-medium">{m.fieldHead}</th>
                  <th scope="col" className="py-2 font-medium">{m.problemHead}</th>
                </tr>
              </thead>
              <tbody>
                {outcome.rows.map((r, i) => (
                  <tr key={`${r.row}-${r.field}-${i}`} className="border-b border-border last:border-0">
                    <td className="py-2 pr-4 font-mono text-xs tabular-nums">{r.row}</td>
                    <td className="py-2 pr-4 font-mono text-xs whitespace-nowrap">{r.field}</td>
                    <td lang="en" className="min-w-48 py-2 text-pretty">{r.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {outcome.truncated && <p className="text-sm text-muted">{m.truncated}</p>}
        </section>
      )}
    </div>
  );
}
