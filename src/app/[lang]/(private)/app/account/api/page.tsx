import type { Metadata } from "next";
import { ApiKeys } from "@/features/account/api-keys";
import { getLocale, getMessages } from "@/i18n/server";
import { pageTitle } from "@/lib/site";

// Rendered per request like every private page: no instant-navigation validation.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: pageTitle((await getMessages()).account.apiKeys.title) };
}

/** The current workspace's API keys (backend PLAN item 67). */
export default async function ApiKeysPage() {
  const locale = await getLocale();
  const t = await getMessages();
  return <ApiKeys t={t.account.apiKeys} locale={locale} />;
}
