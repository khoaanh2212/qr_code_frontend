"use client";

import { useRef, useState } from "react";
import { FormAlert } from "@/components/form/form-bits";
import { Button } from "@/components/ui/button";
import { SavedNote, Section } from "@/features/account/section";
import { redirectToLogin } from "@/features/auth/require-session";
import { format, type Locale } from "@/i18n/config";
import { ApiError } from "@/lib/api";
import { formatDate } from "@/lib/format/time";
import { revokeInvite, type Invite } from "./api";
import { teamError, type TeamMessages } from "./errors";

/** The open invitations, each revocable (no confirmation: inviting again undoes it). */
export function InvitesList({
  t,
  locale,
  wid,
  invites,
  setInvites,
}: {
  t: TeamMessages;
  locale: Locale;
  wid: string;
  invites: Invite[];
  setInvites: (next: (invites: Invite[]) => Invite[]) => void;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string>();
  const [alert, setAlert] = useState<string>();
  // Stays rendered whether the list or its empty line shows: focus lands here after a revoke.
  const regionRef = useRef<HTMLDivElement>(null);

  async function revoke(inv: Invite) {
    if (busyId) return;
    setBusyId(inv.id);
    setNotice(undefined);
    setAlert(undefined);
    const drop = () => setInvites((list) => list.filter((i) => i.id !== inv.id));
    try {
      await revokeInvite(wid, inv.id);
      drop();
      setNotice(format(t.revoked, { email: inv.email }));
      requestAnimationFrame(() => regionRef.current?.focus());
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return redirectToLogin();
      // Already gone (accepted, expired or revoked elsewhere): drop it as well.
      if (err instanceof ApiError && err.status === 404) drop();
      setAlert(teamError(err, t));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Section title={t.invitesTitle}>
      <div ref={regionRef} tabIndex={-1} className="outline-none">
        {invites.length === 0 ? (
          <p className="text-sm text-muted">{t.invitesEmpty}</p>
        ) : (
          <ul aria-label={t.invitesTitle} className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
            {invites.map((inv) => (
              <li key={inv.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-4">
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="text-sm font-medium break-all">{inv.email}</p>
                  <p className="text-sm text-muted">
                    {t.roles[inv.role]} · {format(t.expires, { date: formatDate(inv.expires_at, locale) })}
                  </p>
                </div>
                <Button variant="secondary" aria-label={format(t.revokeFor, { email: inv.email })} busy={busyId === inv.id} onClick={() => void revoke(inv)}>
                  {t.revoke}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <SavedNote message={notice} />
      <FormAlert message={alert} />
    </Section>
  );
}
