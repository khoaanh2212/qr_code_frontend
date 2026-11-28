"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DEFAULT_LOCALE, localizePath, splitLocale } from "@/i18n/config";

/**
 * A link to the plan and usage page (backend PLAN item 61; after a "limit reached" message) or to
 * the pricing page (item 63), in the language of the page it sits on.
 */
type PlanPath = "/app/account/plan" | "/pricing";

export function PlanLink({ label, path = "/app/account/plan" }: { label: string; path?: PlanPath }) {
  const pathname = usePathname();
  const locale = pathname ? splitLocale(pathname).locale : DEFAULT_LOCALE;
  return (
    <Link
      href={localizePath(locale, path)}
      className="inline-flex min-h-11 w-fit items-center text-sm font-medium text-accent underline-offset-4 hover:underline"
    >
      {label}
    </Link>
  );
}
