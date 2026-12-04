import { Check, Sparkles } from "lucide-react";
import { ButtonLink, TextLink } from "@/components/form/form-bits";
import { EmptyState } from "@/components/ui/empty-state";
import { localizePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages/en";

/**
 * The free plan stores nothing (backend PLAN, 2026-12-04): static codes only. Dynamic codes,
 * imports, uploads, folders and templates are paid. The API refuses them anyway; this only spares
 * the person a form that cannot succeed.
 */
export function isFreePlan(workspace: { plan?: string } | undefined): boolean {
  return workspace?.plan === "free";
}

/** In place of creating a dynamic code on the free plan: what a paid plan adds, and the free way out. */
export function UpgradePrompt({ t, locale }: { t: Messages["codes"]["upgrade"]; locale: Locale }) {
  return (
    <EmptyState
      icon={Sparkles}
      title={t.title}
      action={
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <ButtonLink href={localizePath(locale, "/pricing")}>{t.cta}</ButtonLink>
          <TextLink href={localizePath(locale, "/")}>{t.static}</TextLink>
        </div>
      }
    >
      <p>{t.intro}</p>
      <ul className="mt-3 flex flex-col gap-2">
        {[t.edit, t.scans, t.more].map((benefit) => (
          <li key={benefit} className="flex items-start gap-2 text-foreground">
            <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
            {benefit}
          </li>
        ))}
      </ul>
    </EmptyState>
  );
}
