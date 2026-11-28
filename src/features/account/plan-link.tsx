"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DEFAULT_LOCALE, localizePath, splitLocale } from "@/i18n/config";

/**
 * The way from a "limit reached" message to the plan and usage page (backend PLAN item 61), in
 * the language of the page it sits on. The pricing page (item 63) takes its place once plans
 * can be bought.
 */
export function PlanLink({ label }: { label: string }) {
  const pathname = usePathname();
  const locale = pathname ? splitLocale(pathname).locale : DEFAULT_LOCALE;
  return (
    <Link
      href={localizePath(locale, "/app/account/plan")}
      className="inline-flex min-h-11 w-fit items-center text-sm font-medium text-accent underline-offset-4 hover:underline"
    >
      {label}
    </Link>
  );
}
