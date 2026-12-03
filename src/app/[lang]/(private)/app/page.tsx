import { CodesList } from "@/features/codes/list/codes-list";
import { getLocale, getMessages } from "@/i18n/server";

// Rendered per request like every private page: no instant-navigation validation.
export const instant = false;

export default async function DashboardPage() {
  const locale = await getLocale();
  const t = await getMessages();
  return <CodesList t={t.codes} auth={t.auth} templatesLabel={t.templates.manage} planNames={t.account.plan.names} locale={locale} />;
}
