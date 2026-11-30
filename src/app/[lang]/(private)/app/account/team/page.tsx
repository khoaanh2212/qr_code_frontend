import type { Metadata } from "next";
import { Team } from "@/features/team/team";
import { getLocale, getMessages } from "@/i18n/server";
import { pageTitle } from "@/lib/site";

// Rendered per request like every private page: no instant-navigation validation.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: pageTitle((await getMessages()).account.tabs.team) };
}

export default async function TeamPage() {
  const locale = await getLocale();
  const t = await getMessages();
  return <Team t={t.account.team} session={t.session} locale={locale} />;
}
