"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { PlanLink } from "@/features/account/plan-link";
import { isFreePlan, UpgradePrompt } from "@/features/account/upgrade-prompt";
import { FormAlert, TextLink } from "@/components/form/form-bits";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { Captcha, type CaptchaConfig } from "@/features/auth/captcha";
import type { AuthMessages } from "@/features/auth/form-rules";
import { redirectToLogin, useWorkspace } from "@/features/auth/require-session";
import { localizePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { ApiError } from "@/lib/api";
import { getPageTypes } from "@/features/pages/api";
import {
  buildContent,
  contentPath,
  editableTypes,
  editorPath,
  initialContent,
  type PageBody,
  type PageDraft,
  type PageTypeInfo,
} from "@/features/pages/content";
import { OpensIcon, OpensPicker, type OpensOption } from "@/features/pages/opens-picker";
import { PagePreview } from "@/features/pages/page-preview";
import { socialUrl } from "@/lib/qr/social";
import { focusPageField, PageEditor } from "@/features/pages/page-editor";
import { createCode } from "./api";
import { DEFAULT_LOOK, designFromLook, lookScannable, type CodeLook } from "./design";
import {
  destinationFor,
  initialDestination,
  isDestinationField,
  type DestinationBody,
  type DestinationField,
  type DestinationState,
} from "./destination";
import { DestinationFields } from "./destination-fields";
import { DestinationPhone } from "./destination-phone";
import { codeFailure, type CodeField } from "./errors";
import { clearHandoff, readHandoff } from "./handoff";
import { LookFields } from "./look-fields";
import { PREVIEW_ID, PreviewPane, useLookPreview } from "./design-preview";
import { useUnsavedChanges } from "@/lib/browser/use-unsaved-changes";

export const NAME_MAX = 100;

type T = Messages["codes"];
type Step = "destination" | "design";

/**
 * What the preview encodes: the code's own short link only exists once it is created, so a link
 * of the same shape stands in for it. The design is what the preview is for.
 */
const SAMPLE_LINK = "https://example.com/AbCd1234";
/** How long after a step change a click on a creating button is taken for a double click. */
const STEP_GUARD_MS = 500;
/** A hosted page's colors until the user picks others (the brand Azure, as the API's sample pages). */
const DEFAULT_THEME = { primary: "#0b72d9", button: "#0b72d9" };

/**
 * "New dynamic code" in two steps: the destination (and a name), then the design beside a live
 * preview. The code is created by the last button ("Create dynamic code", or "Create with the
 * default design" on the first step), or by itself when the generator's Download with "Track
 * scans" on sent the visitor here (the hand-off's `auto`); otherwise leaving earlier leaves
 * nothing behind. Afterwards
 * the list greets the new code with its download dialog (`?ready=`). The actions sit in a bar
 * fixed to the bottom edge at every width; on narrow screens it also carries a thumbnail of the
 * preview that jumps to it.
 */
export function CodeForm({
  t,
  generator,
  pages,
  templates,
  uploads,
  auth,
  locale,
  captcha,
}: {
  t: T;
  generator: Messages["generator"];
  pages: Messages["pages"];
  templates: Messages["templates"];
  uploads: Messages["uploads"];
  auth: AuthMessages;
  locale: Locale;
  captcha: CaptchaConfig;
}) {
  const w = t.wizard;
  const router = useRouter();
  const guard = useUnsavedChanges(t.leaveUnsaved);
  const workspace = useWorkspace();
  // The public generator ("Track scans") and the hosted page types' public pages hand over its destination and look. The form
  // renders only on the client (after the session check), so reading storage here is safe.
  const [handoff] = useState(readHandoff);
  useEffect(clearHandoff, []);
  const [step, setStep] = useState<Step>("destination");
  const [name, setName] = useState("");
  // A social profile link from the generator opens as its preset.
  const [destination, setDestination] = useState<DestinationState>(() => initialDestination(handoff?.url ?? ""));
  const [look, setLook] = useState<CodeLook>(() => ({
    ...DEFAULT_LOOK,
    ...handoff?.style,
    fg: handoff?.fg ?? DEFAULT_LOOK.fg,
    bg: handoff?.bg ?? DEFAULT_LOOK.bg,
  }));
  // What the code opens: "url" or "social" (a link), or "page:<type>" (a hosted page; a page
  // type may share a link's name, as "social" does).
  const [opens, setOpens] = useState<string>(() =>
    handoff?.opens ? pageOption(handoff.opens) : initialDestination(handoff?.url ?? "").kind,
  );
  const [pageTypes, setPageTypes] = useState<PageTypeInfo[] | null>(null);
  const [typesFailed, setTypesFailed] = useState(false);
  const [typesTry, setTypesTry] = useState(0);
  /** Each type keeps its content, so looking at another type loses nothing. */
  const [drafts, setDrafts] = useState<Record<string, PageDraft>>({});
  const [theme, setTheme] = useState(DEFAULT_THEME);
  const [pageErrors, setPageErrors] = useState<Record<string, string>>({});
  const [token, setToken] = useState<string | null>(null);
  const [reset, setReset] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ field?: CodeField; message: string; limit?: boolean } | null>(null);
  const targetRef = useRef<HTMLInputElement>(null);
  const usernameRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  /** A destination field to focus once the first step is back (a refusal found on the second). */
  const focusTarget = useRef<DestinationField | null>(null);
  /** The same for a page field, by its path (fields carry it as their name). */
  const focusPage = useRef<string | null>(null);
  const moved = useRef(false);
  // When the step last changed: the bar's buttons swap in place, so the second click of a double
  // click on "Next" would land on "Create" (and one on "Back" on "Create with the default design").
  const steppedAt = useRef(0);
  const formId = useId();

  const contrastOk = lookScannable(look);

  // The generator's Download with "Track scans" on: make the code as soon as the bot check passes,
  // once (after qr-code-generator.com, where sign-up ends in the dashboard with the code).
  const autoCreate = useRef(handoff?.auto === true);
  const [autoPending, setAutoPending] = useState(handoff?.auto === true);
  const createNow = useEffectEvent(() => void create(look));
  useEffect(() => {
    if (!autoCreate.current || !token || !workspace || isFreePlan(workspace)) return;
    autoCreate.current = false;
    createNow();
    // create() is busy from here; its outcome (a redirect or an error) is shown as usual.
    setAutoPending(false);
  }, [token, workspace]);

  useEffect(() => {
    const controller = new AbortController();
    getPageTypes(controller.signal)
      .then((types) => {
        setPageTypes(editableTypes(types));
        // A page type handed over from the generator that the API does not offer: a website.
        setOpens((o) => (o === "url" || o === "social" || types.some((p) => pageOption(p.name) === o) ? o : "url"));
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setTypesFailed(true);
        // Without the types, a page type handed over cannot be drawn: a website.
        setOpens((o) => (o === "url" || o === "social" ? o : "url"));
      });
    return () => controller.abort();
  }, [typesTry]);

  const pageType = pageTypes?.find((p) => pageOption(p.name) === opens) ?? null;
  const blank = useMemo(() => (pageType ? initialContent(pageType) : null), [pageType]);
  const draft = pageType ? (drafts[pageType.name] ?? blank) : null;
  const built = useMemo(() => (pageType && draft ? buildContent(pageType, draft) : null), [pageType, draft]);
  const pageBody: PageBody | null = pageType && built?.ok ? { type: pageType.name, theme, content: built.content } : null;

  // Every type the code can open, the chosen one on top as a card; pointing at another card peeks
  // at it in the phone.
  const [peek, setPeek] = useState<string | null>(null);
  const chosenId = useId();
  const options: OpensOption[] = [
    { value: "url", label: generator.social.kindUrl, help: pages.kindHelp.url },
    { value: "social", label: generator.social.kindSocial, help: pages.kindHelp.social },
    ...(pageTypes ?? []).map((p) => {
      const words = (pages.types as Record<string, { name: string; help: string } | undefined>)[p.name];
      return { value: pageOption(p.name), label: words?.name ?? p.name, help: words?.help ?? "" };
    }),
  ];
  const chosen = options.find((o) => o.value === opens);
  // A page type pointed at (or focused) other than the chosen one, shown as its sample.
  const peekedPage = peek && peek !== opens ? (pageTypes?.find((p) => pageOption(p.name) === peek) ?? null) : null;
  // What a scan of a redirect opens, as the API will build it.
  const address =
    destination.kind === "social" ? (destination.link.username.trim() ? socialUrl(destination.link) : "") : destination.url.trim();
  const refusedByPreview = (path: string) => setPageErrors({ [editorPath(path, built?.ok ? built.places : undefined)]: pages.invalid });

  function pick(next: string) {
    setOpens(next);
    setPeek(null);
    setError(null);
    setPageErrors({});
    if (next === "url" || next === "social") setDestination((d) => ({ ...d, kind: next }));
  }

  // A new step starts at its heading; a refused destination goes back to its field.
  useEffect(() => {
    const field = focusTarget.current;
    const pageField = focusPage.current;
    focusPage.current = null;
    if (pageField) {
      // Said in the alert when the editor draws no control for it (a refusal of the page's frame).
      if (!focusPageField(pageField)) setError({ message: pages.invalid });
    } else if (field) {
      focusTarget.current = null;
      (field === "social.text" ? textRef : field === "social.username" ? usernameRef : targetRef).current?.focus();
    } else if (moved.current) {
      headingRef.current?.focus();
    }
    moved.current = false;
  }, [step, pages.invalid]);

  function go(next: Step) {
    moved.current = true;
    steppedAt.current = Date.now();
    setStep(next);
  }

  /** Focuses a page field by its path, or remembers it until the first step is back. */
  function showPageField(path: string | undefined) {
    if (!path) return;
    if (step === "destination") {
      // A field the editor does not draw (a refusal of the page's frame): said in the alert.
      if (!focusPageField(path)) setError({ message: pages.invalid });
    }
    else {
      focusPage.current = path;
      go("destination");
    }
  }

  /** Focuses the destination field a message is about. */
  function focusDestination(field: DestinationField) {
    (field === "social.text" ? textRef : field === "social.username" ? usernameRef : targetRef).current?.focus();
  }

  /** The destination as the API takes it, or null after saying what is wrong with it. */
  function checkedDestination(): DestinationBody | { page: PageBody } | null {
    if (pageType) {
      if (built?.ok) return { page: { type: pageType.name, theme, content: built.content } };
      const missing = built && !built.ok ? built.missing : [];
      setPageErrors(Object.fromEntries(missing.map((path) => [path, pages.required])));
      setError({ message: pages.missingSome });
      if (missing[0]) showPageField(missing[0]);
      else if (step !== "destination") go("destination");
      return null;
    }
    const checked = destinationFor(destination, t);
    if (checked.ok) {
      if ("target_url" in checked.body && checked.body.target_url !== destination.url) setDestination((d) => ({ ...d, url: checked.url }));
      return checked.body;
    }
    setError({ field: checked.field, message: checked.message });
    if (step === "destination") focusDestination(checked.field);
    else {
      focusTarget.current = checked.field;
      go("destination");
    }
    return null;
  }

  function next(e: FormEvent) {
    e.preventDefault();
    if (busy || checkedDestination() === null) return;
    setError(null);
    go("design");
  }

  async function create(withLook: CodeLook) {
    if (!workspace || busy) return;
    if (Date.now() - steppedAt.current < STEP_GUARD_MS) return; // the tail of a double click
    const where = checkedDestination();
    if (where === null) return;
    if (!lookScannable(withLook)) return setError({ field: "colors", message: t.errors.colors });
    if (!token) return setError({ message: auth.errors.captchaRequired });
    setBusy(true);
    setError(null);
    try {
      const code = await createCode(workspace.id, {
        name: name.trim(),
        ...where,
        design: designFromLook(withLook),
        captcha_token: token,
      });
      guard.saved();
      router.push(`${localizePath(locale, "/app")}?ready=${encodeURIComponent(code.id)}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return redirectToLogin();
      const sent = err instanceof ApiError && err.code === "validation_error" ? contentPath(err.field) : undefined;
      const path = sent && editorPath(sent, built?.ok ? built.places : undefined);
      if (path) {
        // A refused page field: back to the page, at the field.
        setPageErrors({ [path]: pages.invalid });
        setError(null);
        showPageField(path);
        setReset((n) => n + 1);
        setBusy(false);
        return;
      }
      const failure = codeFailure(err, t, auth);
      setError(failure);
      // The address and the name live on the first step: show the refusal where it can be fixed.
      const at = isDestinationField(failure.field) ? failure.field : null;
      if ((at || failure.field === "name") && step !== "destination") {
        focusTarget.current = at;
        go("destination");
      } else if (at) focusDestination(at);
      setReset((n) => n + 1);
      setBusy(false);
    }
  }

  const { preview } = useLookPreview(look, SAMPLE_LINK, step === "design");

  // A refusal about a field the current step does not show (the default design, say, from the
  // first step) is said in the alert, so it is never silent.
  const fieldsHere: CodeField[] =
    step === "destination" ? ["target_url", "social.username", "social.text", "name"] : ["colors", "frame_text"];
  const alert = error && (!error.field || !fieldsHere.includes(error.field)) ? error.message : undefined;

  const steps: { id: Step; label: string }[] = [
    { id: "destination", label: w.stepDestination },
    { id: "design", label: w.stepDesign },
  ];

  if (isFreePlan(workspace)) {
    return (
      <div className="flex flex-col gap-6">
        <TextLink href={localizePath(locale, "/app")}>← {t.back}</TextLink>
        <h1 className="text-2xl font-semibold">{t.newTitle}</h1>
        <UpgradePrompt t={t.upgrade} locale={locale} />
      </div>
    );
  }

  return (
    // Room below for the action bar, which is fixed to the bottom edge.
    <div className="flex flex-col gap-6 pb-[calc(11rem+env(safe-area-inset-bottom))]">
      <TextLink href={localizePath(locale, "/app")}>← {t.back}</TextLink>
      <header className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t.newTitle}</h1>
          <p className="max-w-prose text-sm text-pretty text-muted">{t.newIntro}</p>
        </div>
        <ol aria-label={w.steps} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          {steps.map((s, i) => (
            <li
              key={s.id}
              aria-current={s.id === step ? "step" : undefined}
              className={`inline-flex items-center gap-2 ${s.id === step ? "font-semibold" : "text-muted"}`}
            >
              <span
                aria-hidden="true"
                className={`inline-flex size-6 items-center justify-center rounded-full border text-xs tabular-nums ${
                  s.id === step ? "border-accent bg-accent text-accent-foreground" : "border-control"
                }`}
              >
                {i + 1}
              </span>
              {s.label}
              {i < steps.length - 1 && <span aria-hidden="true" className="ml-1 h-px w-6 bg-border sm:w-10" />}
            </li>
          ))}
        </ol>
      </header>

      {step === "destination" ? (
        // The chosen type on top as a card with its fields, the phone beside it (below it on
        // phones), then every other type to pick from (qr-code-generator.com's layout).
        <form
          id={formId}
          noValidate
          onSubmit={next}
          onChange={guard.changed}
          className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start lg:gap-x-12"
        >
          <section aria-labelledby={chosenId} className="flex min-w-0 flex-col gap-5 rounded-lg border border-border bg-surface p-5 sm:p-6">
            <header className="flex items-start gap-3">
              <OpensIcon value={opens} className="mt-0.5 size-7 shrink-0 text-accent" />
              <div className="flex min-w-0 flex-col gap-1">
                <h2 id={chosenId} ref={headingRef} tabIndex={-1} className="text-xl font-semibold">
                  {chosen?.label ?? w.destinationTitle}
                </h2>
                {chosen?.help && <p className="text-sm text-pretty text-muted">{chosen.help}</p>}
              </div>
            </header>
            {pageType && draft && workspace ? (
              <PageEditor
                t={pages}
                generator={generator}
                workspaceId={workspace.id}
                lang={locale}
                type={pageType}
                draft={draft}
                onDraft={(update) => {
                  setDrafts((all) => ({ ...all, [pageType.name]: update(all[pageType.name] ?? initialContent(pageType)) }));
                  guard.changed(); // list and upload buttons change the page without a change event
                  if (Object.keys(pageErrors).length > 0) setPageErrors({});
                  if (error) setError(null);
                }}
                theme={theme}
                onTheme={(update) => {
                  setTheme(update);
                  guard.changed();
                }}
                errors={pageErrors}
                body={pageBody}
                preview={false}
                onRefused={refusedByPreview}
              />
            ) : (
              <DestinationFields
                t={t}
                generator={generator}
                value={destination}
                error={error}
                urlRef={targetRef}
                usernameRef={usernameRef}
                textRef={textRef}
                hideKind
                onChange={(update) => {
                  setDestination(update);
                  guard.changed();
                  if (error?.field === "target_url" || error?.field?.startsWith("social.")) setError(null);
                }}
              />
            )}
            <TextField
              label={t.name}
              help={t.nameHelp}
              maxLength={NAME_MAX}
              autoComplete="off"
              value={name}
              error={error?.field === "name" ? error.message : undefined}
              onChange={(e) => setName(e.target.value)}
            />
          </section>
          {/* On phones the phone frame comes last, so the type grid follows the chosen card. */}
          <div className="order-last lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:order-none lg:col-start-2 lg:row-span-2 lg:row-start-1">
            {/* The chosen page keeps its preview while another card is peeked at (hidden then),
                so pointing around never draws it again. */}
            {pageType && (
              <div hidden={peekedPage !== null || (peek !== null && peek !== opens)}>
                <PagePreview
                  key={pageType.name}
                  t={pages}
                  workspaceId={workspace?.id ?? ""}
                  type={pageType.name}
                  lang={locale}
                  body={workspace ? pageBody : null}
                  onRefused={refusedByPreview}
                />
              </div>
            )}
            {peekedPage && (
              <PagePreview key={`peek-${peekedPage.name}`} t={pages} workspaceId="" type={peekedPage.name} lang={locale} body={null} />
            )}
            {!pageType && !peekedPage && (
              <DestinationPhone label={pages.webPreview} empty={pages.webPreviewEmpty} address={peek && peek !== opens ? "" : address} />
            )}
            {pageType && !peekedPage && peek !== null && peek !== opens && (
              <DestinationPhone label={pages.webPreview} empty={pages.webPreviewEmpty} address="" />
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-3">
            <OpensPicker legend={pages.moreTypes} options={options} value={opens} onPeek={setPeek} onChange={pick} />
            {typesFailed && !pageTypes && (
              <p role="status" className="flex flex-wrap items-center gap-2 text-sm text-muted">
                {pages.typesFailed}
                <button
                  type="button"
                  onClick={() => {
                    setTypesFailed(false);
                    setTypesTry((n) => n + 1);
                  }}
                  className="inline-flex min-h-11 items-center font-medium text-accent underline-offset-4 hover:underline"
                >
                  {pages.retry}
                </button>
              </p>
            )}
          </div>
        </form>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-10">
          {/* First in the document, so it is first on narrow screens for everyone; beside the options from `lg`. */}
          <PreviewPane
            t={t}
            preview={preview}
            blocked={!contrastOk}
            transparent={look.transparent}
            note={w.previewNote}
            resetLabel={w.resetDesign}
            onReset={() => setLook(DEFAULT_LOOK)}
          />
          <form
            id={formId}
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void create(look);
            }}
            onChange={guard.changed}
            onKeyDown={(e) => {
              // Enter in a text field (a color, the frame's caption) must not create the code.
              if (e.key === "Enter" && e.target instanceof HTMLInputElement) e.preventDefault();
            }}
            className="flex min-w-0 flex-col gap-5 lg:max-w-xl"
          >
            <h2 ref={headingRef} tabIndex={-1} className="text-lg font-semibold">
              {w.stepDesign}
            </h2>
            <LookFields
              t={t}
              generator={generator}
              look={look}
              onChange={(update, filled) => {
                setLook(update);
                if (!filled) guard.changed(); // templates and logo uploads change the look without a change event
                if (error?.field === "colors" || error?.field === "frame_text") setError(null);
              }}
              error={error}
              templates={workspace ? { t: templates, workspaceId: workspace.id } : undefined}
              uploads={workspace ? { t: uploads, workspaceId: workspace.id } : undefined}
            />
          </form>
        </div>
      )}

      <div className="max-w-xl">
        <Captcha
          config={captcha}
          locale={locale}
          labels={{ label: auth.captchaLabel, loadFailed: auth.captchaLoadFailed, retry: auth.retry }}
          resetSignal={reset}
          onToken={setToken}
        />
      </div>
      {(autoPending || (busy && step === "destination")) && (
        <p role="status" className="text-sm font-medium">
          {w.autoCreating}
        </p>
      )}
      <FormAlert message={alert} />
      {alert && error?.limit && <PlanLink label={t.errors.limitLink} />}

      <div data-fixed-bar className="fixed inset-x-0 bottom-[var(--cookie-bar-h,0px)] z-20 border-t border-border bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-end gap-3">
          {step === "design" && preview.src && (
            <button
              type="button"
              aria-label={w.showPreview}
              title={w.showPreview}
              onClick={() => document.getElementById(PREVIEW_ID)?.scrollIntoView?.({ block: "start" })}
              className="mr-auto flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-[2px] border border-control bg-white p-0.5 lg:hidden"
            >
              {/* A blob: URL from the API; next/image cannot optimize it. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview.src} alt="" className="size-full object-contain" />
            </button>
          )}
          {/* Keyed per step: the buttons of one step are never reused as the other's. */}
          {step === "destination" ? (
            <div key="destination" className="contents">
              <Button variant="secondary" busy={busy} onClick={() => void create(DEFAULT_LOOK)}>
                {w.skipDesign}
              </Button>
              <Button type="submit" form={formId}>
                {w.next}
              </Button>
            </div>
          ) : (
            <div key="design" className="contents">
              <Button variant="secondary" onClick={() => !busy && go("destination")}>
                {w.back}
              </Button>
              <Button type="submit" form={formId} busy={busy}>
                {t.create}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** A hosted page type's value among what a code opens (never a link's "url" or "social"). */
function pageOption(type: string): string {
  return `page:${type}`;
}
