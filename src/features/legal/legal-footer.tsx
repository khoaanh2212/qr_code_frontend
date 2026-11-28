import Link from "next/link";
import { localizePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";

const LINK = "inline-flex min-h-11 items-center underline-offset-4 hover:text-foreground hover:underline";

/** The footer's legal part on both surfaces: the policy, the terms and QR Code's trademark owner. */
export function LegalFooter({ t, locale }: { t: Messages["legal"]; locale: Locale }) {
  return (
    <>
      <p className="flex flex-wrap items-center justify-center gap-x-4">
        <Link href={localizePath(locale, "/privacy")} className={LINK}>
          {t.privacyTitle}
        </Link>
        <Link href={localizePath(locale, "/terms")} className={LINK}>
          {t.termsTitle}
        </Link>
      </p>
      <p className="text-xs">{t.trademark}</p>
    </>
  );
}
