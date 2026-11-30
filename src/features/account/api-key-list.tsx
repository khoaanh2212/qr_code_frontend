"use client";

import { KeyRound } from "lucide-react";
import { useRef, useState } from "react";
import { FormAlert } from "@/components/form/form-bits";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { redirectToLogin } from "@/features/auth/require-session";
import { format, type Locale } from "@/i18n/config";
import { ApiError } from "@/lib/api";
import type { ApiKey } from "@/lib/api/types";
import { formatRelative } from "@/lib/format/time";
import { apiKeyError, revokeApiKey, type ApiKeyMessages } from "./api-keys-api";
import { SavedNote } from "./section";

/** The workspace's live keys, each revocable after a confirmation (programs using it stop). */
export function ApiKeyList({
  t,
  locale,
  wid,
  keys,
  setKeys,
}: {
  t: ApiKeyMessages;
  locale: Locale;
  wid: string;
  keys: ApiKey[];
  setKeys: (next: (keys: ApiKey[]) => ApiKey[]) => void;
}) {
  const [revoking, setRevoking] = useState<ApiKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [alert, setAlert] = useState<string>();
  // Stays rendered whether the list or its empty line shows: focus lands here after a revoke.
  const regionRef = useRef<HTMLDivElement>(null);

  async function confirmRevoke() {
    if (!revoking || busy) return;
    const target = revoking;
    setBusy(true);
    setDialogError(undefined);
    setAlert(undefined);
    const drop = () => setKeys((list) => list.filter((k) => k.id !== target.id));
    try {
      await revokeApiKey(wid, target.id);
      drop();
      setNotice(format(t.revoked, { name: target.name }));
      setRevoking(null);
      requestAnimationFrame(() => regionRef.current?.focus());
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return redirectToLogin();
      if (err instanceof ApiError && err.status === 404) {
        drop();
        setRevoking(null);
        setAlert(apiKeyError(err, t));
        requestAnimationFrame(() => regionRef.current?.focus());
      } else setDialogError(apiKeyError(err, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div ref={regionRef} tabIndex={-1} className="outline-none">
        {keys.length === 0 ? (
          <p className="text-sm text-muted">{t.empty}</p>
        ) : (
          <ul aria-label={t.listTitle} className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
            {keys.map((k) => (
              <li key={k.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-4">
                <KeyRound aria-hidden="true" className="size-5 shrink-0 text-muted" strokeWidth={1.75} />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="flex flex-wrap items-baseline gap-x-2 text-sm font-medium">
                    <span className="break-all">{k.name}</span>
                    <span className="text-xs font-normal text-muted">{t.roles[k.role]}</span>
                  </p>
                  <p className="font-mono text-xs text-muted">{`pqr_${k.prefix}…`}</p>
                  <p className="flex flex-wrap gap-x-1.5 text-xs text-muted">
                    {k.created_by_email && (
                      <>
                        <span className="break-all">{format(t.createdBy, { email: k.created_by_email })}</span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <span>{k.last_used_at ? format(t.lastUsed, { when: formatRelative(k.last_used_at, locale) }) : t.neverUsed}</span>
                  </p>
                </div>
                <Button
                  variant="secondary"
                  aria-label={format(t.revokeFor, { name: k.name })}
                  onClick={() => {
                    setDialogError(undefined);
                    setRevoking(k);
                  }}
                >
                  {t.revoke}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <SavedNote message={notice} />
      <FormAlert message={alert} />
      <ConfirmDialog
        open={revoking !== null}
        title={format(t.revokeTitle, { name: revoking?.name ?? "" })}
        confirmLabel={t.revokeConfirm}
        cancelLabel={t.cancel}
        busy={busy}
        error={dialogError}
        onConfirm={() => void confirmRevoke()}
        onCancel={() => setRevoking(null)}
      >
        <p>{t.revokeBody}</p>
      </ConfirmDialog>
    </>
  );
}
