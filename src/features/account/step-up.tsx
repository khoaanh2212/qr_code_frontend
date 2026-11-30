"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { PasswordField } from "@/components/ui/text-field";

/** The texts a step-up panel shows; each screen that asks for one words its own intro. */
export interface StepUpMessages {
  stepUpTitle: string;
  stepUpIntro: string;
  stepUpPassword: string;
  stepUpSubmit: string;
  stepUpRequired: string;
  stepUpGoogleIntro: string;
  stepUpGoogle: string;
  showPassword: string;
}

/**
 * Confirms it is the account's owner before a sensitive change (the API answers
 * reauth_required): the password, or for an account without one a Google login that comes back
 * here. `confirm` returns the message to show when the password is refused.
 */
export function StepUp({
  s,
  cancelLabel,
  hasPassword,
  googleHref,
  working,
  confirm,
  onCancel,
}: {
  s: StepUpMessages;
  cancelLabel: string;
  hasPassword: boolean;
  googleHref: string;
  working: string;
  confirm: (password: string) => Promise<string | undefined>;
  onCancel: () => void;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const linkRef = useRef<HTMLAnchorElement>(null);
  useEffect(() => (hasPassword ? ref.current : linkRef.current)?.focus(), [hasPassword]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (password === "") {
      setError(s.stepUpRequired);
      return ref.current?.focus();
    }
    setBusy(true);
    const failed = await confirm(password);
    setBusy(false);
    if (failed) {
      setError(failed);
      ref.current?.select();
    }
  }

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border p-4">
      <h3 className="text-sm font-semibold">{s.stepUpTitle}</h3>
      {hasPassword ? (
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <p className="text-sm text-pretty text-muted">{s.stepUpIntro}</p>
          <PasswordField
            ref={ref}
            label={s.stepUpPassword}
            autoComplete="current-password"
            value={password}
            error={error}
            showLabel={s.showPassword}
            onChange={(e) => {
              setPassword(e.target.value);
              setError(undefined);
            }}
          />
          <div className="flex flex-wrap gap-3">
            <Button type="submit" busy={busy}>
              {busy ? working : s.stepUpSubmit}
            </Button>
            <Button variant="secondary" onClick={onCancel}>
              {cancelLabel}
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-pretty text-muted">{s.stepUpGoogleIntro}</p>
          <div className="flex flex-wrap gap-3">
            <a
              ref={linkRef}
              href={googleHref}
              className="inline-flex min-h-11 items-center justify-center rounded-md border border-control px-4 text-sm font-semibold hover:bg-foreground/5"
            >
              {s.stepUpGoogle}
            </a>
            <Button variant="secondary" onClick={onCancel}>
              {cancelLabel}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
