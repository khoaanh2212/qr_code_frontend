import type { Metadata } from "next";
import { InviteFlow } from "@/features/team/invite";
import { getLocale, getMessages } from "@/i18n/server";

// Rendered per request like every private page: no instant-navigation validation.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).invite.title };
}

/** The link of an invitation email: `/invite#token=…` (backend PLAN item 66). */
export default async function InvitePage() {
  const locale = await getLocale();
  const t = await getMessages();
  return (
    <>
      <h1 className="text-2xl font-semibold text-balance">{t.invite.title}</h1>
      <InviteFlow t={t.invite} roles={t.account.team.roles} session={t.session} locale={locale} />
    </>
  );
}
