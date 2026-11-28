import Link from "next/link";
import { localizePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { richText } from "./rich-text";

/** "Creating an account / continuing with Google accepts the terms and the policy", with links. */
export function TermsConsent({ template, t, locale }: { template: string; t: Messages["auth"]; locale: Locale }) {
  const link = (path: string, label: string) => (
    <Link href={localizePath(locale, path)} className="font-medium text-accent underline-offset-4 hover:underline">
      {label}
    </Link>
  );
  return (
    <p className="text-sm text-pretty text-muted">
      {richText(template, { terms: link("/terms", t.termsLink), privacy: link("/privacy", t.privacyLink) })}
    </p>
  );
}
