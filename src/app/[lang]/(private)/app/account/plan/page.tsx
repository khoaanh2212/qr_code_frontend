import type { Metadata } from "next";
import { PlanUsage } from "@/features/account/plan-usage";
import { getLocale, getMessages } from "@/i18n/server";
import { pageTitle } from "@/lib/site";

// Rendered per request like every private page: no instant-navigation validation.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: pageTitle((await getMessages()).account.tabs.plan) };
}

export default async function PlanPage() {
  const locale = await getLocale();
  const t = await getMessages();
  return <PlanUsage t={t.account.plan} billing={t.account.billing} locale={locale} />;
}
