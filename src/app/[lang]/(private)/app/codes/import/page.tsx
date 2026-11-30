import type { Metadata } from "next";
import { getCaptchaConfig } from "@/features/auth/server";
import { CodeImport } from "@/features/codes/import/code-import";
import { getLocale, getMessages } from "@/i18n/server";
import { pageTitle } from "@/lib/site";

// Rendered per request like every private page: no instant-navigation validation.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getMessages();
  return { title: pageTitle(t.codes.imports.title) };
}

export default async function ImportCodesPage() {
  const locale = await getLocale();
  const t = await getMessages();
  return <CodeImport t={t.codes} auth={t.auth} locale={locale} captcha={await getCaptchaConfig()} />;
}
