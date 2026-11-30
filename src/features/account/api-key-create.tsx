"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { FormAlert } from "@/components/form/form-bits";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { Select } from "@/components/ui/select";
import { TextField } from "@/components/ui/text-field";
import { googleStartUrl } from "@/features/auth/google";
import { redirectToLogin } from "@/features/auth/require-session";
import { ApiError, toApiError } from "@/lib/api";
import type { ApiKey } from "@/lib/api/types";
import { config } from "@/lib/config";
import { apiKeyError, createApiKey, type ApiKeyMessages } from "./api-keys-api";
import { reauth } from "./mfa-api";
import { Section } from "./section";
import { StepUp } from "./step-up";

type Role = ApiKey["role"];

/**
 * Creates a key: name and access, a password confirmation when the API asks for one (a key
 * outlives sessions), then the secret, shown once with a copy button and an example request.
 */
export function ApiKeyCreate({ t, wid, hasPassword, onCreated }: { t: ApiKeyMessages; wid: string; hasPassword: boolean; onCreated: (key: ApiKey) => void }) {
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("editor");
  const [problem, setProblem] = useState<string>();
  const [alert, setAlert] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [stepUp, setStepUp] = useState(false);
  const [secret, setSecret] = useState<string | null>(null);
  // What the step-up replays: the values of the submit that asked for it.
  const pending = useRef<{ name: string; role: Role } | null>(null);
  // Back to the form after the step-up: focus returns to its first field.
  const refocus = () => requestAnimationFrame(() => nameRef.current?.focus());

  /**
   * Sends the key with the values checked at submit (a replay after the step-up reuses them);
   * false when it did not go through (the step-up panel may have opened).
   */
  async function send(input: { name: string; role: Role }): Promise<boolean> {
    setBusy(true);
    setAlert(undefined);
    try {
      const { api_key, secret: plain } = await createApiKey(wid, input);
      onCreated(api_key);
      setName("");
      setSecret(plain);
      return true;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        redirectToLogin();
        return false;
      }
      const code = toApiError(err).code;
      if (code === "reauth_required" || code === "google_reauth_required") setStepUp(true);
      else if (err instanceof ApiError && err.code === "validation_error" && err.field === "name") {
        setProblem(apiKeyError(err, t));
        nameRef.current?.focus();
      } else {
        setAlert(apiKeyError(err, t));
        nameRef.current?.focus();
      }
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const trimmed = name.trim();
    if (trimmed === "" || [...trimmed].length > 100) {
      setProblem(t.errors.name);
      return nameRef.current?.focus();
    }
    setProblem(undefined);
    pending.current = { name: trimmed, role };
    await send(pending.current);
  }

  return (
    <Section title={t.createTitle} description={t.intro}>
      {secret ? (
        <NewKey
          t={t}
          secret={secret}
          wid={wid}
          onDone={() => {
            setSecret(null);
            refocus();
          }}
        />
      ) : stepUp ? (
        <StepUp
          s={t}
          cancelLabel={t.cancel}
          hasPassword={hasPassword}
          googleHref={googleStartUrl({ returnTo: window.location.pathname, reauth: true })}
          working={t.stepUpSubmit}
          confirm={async (password) => {
            try {
              await reauth(password);
            } catch (err) {
              if (err instanceof ApiError && err.status === 401) {
                redirectToLogin();
                return undefined;
              }
              return toApiError(err).code === "validation_error" ? t.stepUpWrong : apiKeyError(err, t);
            }
            // Cancelled while the password was being checked: nothing is created.
            const input = pending.current;
            if (!input) return undefined;
            setStepUp(false);
            await send(input);
            return undefined;
          }}
          onCancel={() => {
            pending.current = null;
            setStepUp(false);
            refocus();
          }}
        />
      ) : (
        <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
          <p className="text-sm text-pretty text-muted">{t.createIntro}</p>
          <TextField
            ref={nameRef}
            label={t.name}
            help={t.nameHelp}
            maxLength={100}
            autoComplete="off"
            value={name}
            error={problem}
            aria-invalid={problem ? true : undefined}
            onChange={(e) => setName(e.target.value)}
          />
          <div className="flex flex-col gap-1.5">
            <Select stacked label={t.role} value={role} options={(["editor", "viewer"] as const).map((r) => ({ value: r, label: t.roles[r] }))} onChange={setRole} />
            {/* What the chosen access allows, read out when the choice changes. */}
            <p aria-live="polite" className="text-sm text-pretty text-muted">
              {t.roleHelp[role]}
            </p>
          </div>
          <div>
            <Button type="submit" busy={busy}>
              {t.create}
            </Button>
          </div>
          <FormAlert message={alert} />
        </form>
      )}
    </Section>
  );
}

/** The secret, once: copy it, see an example request, then confirm it is copied. */
function NewKey({ t, secret, wid, onDone }: { t: ApiKeyMessages; secret: string; wid: string; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  // The form that had focus is gone: the panel takes it, and screen readers start here.
  useEffect(() => ref.current?.focus(), []);
  const example = `curl -H "Authorization: Bearer ${secret}" \\\n  ${config.apiBaseUrl}/v1/workspaces/${wid}/codes`;
  return (
    <div ref={ref} tabIndex={-1} role="group" aria-labelledby={titleId} className="flex flex-col gap-4 rounded-lg border border-accent/40 bg-surface p-4 outline-none">
      <h3 id={titleId} className="text-sm font-semibold">
        {t.newTitle}
      </h3>
      <div className="flex items-center gap-2 rounded-md border border-border bg-background p-2">
        <code className="min-w-0 flex-1 font-mono text-sm break-all select-all">{secret}</code>
        <CopyButton value={secret} label={t.copy} copiedLabel={t.copied} failedLabel={t.copyFailed} />
      </div>
      <p className="text-sm text-pretty">{t.newWarning}</p>
      <div className="flex flex-col gap-1.5">
        <p className="text-sm font-medium">{t.example}</p>
        {/* Scrolls sideways on narrow screens: focusable, so a keyboard can scroll it too. */}
        <pre tabIndex={0} role="region" aria-label={t.example} className="overflow-x-auto rounded-md border border-border bg-background p-3 font-mono text-xs leading-relaxed">
          {example}
        </pre>
      </div>
      <div>
        <Button variant="secondary" onClick={onDone}>
          {t.done}
        </Button>
      </div>
    </div>
  );
}
