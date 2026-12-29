"use client";

import { useState } from "react";
import { FormAlert } from "@/components/form/form-bits";
import { Switch } from "@/components/ui/switch";
import { redirectToLogin } from "@/features/auth/require-session";
import type { Messages } from "@/i18n/messages";
import { commonErrorMessage, toApiError } from "@/lib/api";
import type { DynamicCode } from "@/lib/api/types";
import { updateCode } from "../api";

/** Switches the daily email to the workspace's owner about new answers (backend PLAN item 73d). Editors only. */
export function DigestSwitch({ codes, ws, code, onSaved }: { codes: Messages["codes"]; ws: string; code: DynamicCode; onSaved: (code: DynamicCode) => void }) {
  const t = codes.submissions;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  async function change(on: boolean) {
    if (saving) return;
    setSaving(true);
    setError(undefined);
    try {
      onSaved(await updateCode(ws, code.id, { submission_digest: on }));
    } catch (err) {
      const e = toApiError(err);
      if (e.status === 401) return redirectToLogin();
      setError(commonErrorMessage(e, codes.folders.errors) ?? t.digestFailed);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <Switch label={t.digest} help={t.digestHelp} checked={code.submission_digest === true} onChange={(on) => void change(on)} />
      <FormAlert message={error} />
    </div>
  );
}
