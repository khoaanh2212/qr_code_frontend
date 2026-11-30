"use client";

import { usePathname, useRouter } from "next/navigation";
import { Select } from "@/components/ui/select";
import { useOptionalSession } from "@/features/auth/require-session";
import { workspaceLabel } from "@/features/auth/workspaces";
import { localizePath, splitLocale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";

/**
 * The masthead's workspace picker (backend PLAN item 66b): a native select, shown only to an
 * account that belongs to more than one workspace. A code's pages belong to the workspace they
 * were opened in, so switching there goes back to the codes list.
 */
export function WorkspaceSwitcher({ t }: { t: Messages["session"] }) {
  const session = useOptionalSession();
  const pathname = usePathname();
  const router = useRouter();
  if (!session || session.workspaces.length < 2 || !session.current) return null;

  const options = session.workspaces.map((w) => ({ value: w.id, label: workspaceLabel(w, t) }));
  return (
    <Select
      label={t.workspace}
      hideLabel
      value={session.current.id}
      options={options}
      onChange={(id) => {
        // Leave a code's page first: switching remounts the page, which would load the code
        // in a workspace it does not belong to.
        const { locale, rest } = splitLocale(pathname);
        if (rest.startsWith("/app/codes/") && rest !== "/app/codes/new") router.push(localizePath(locale, "/app"));
        session.select(id);
      }}
      className="min-w-0 max-w-[11rem] sm:max-w-[16rem] [&_select]:w-full [&_select]:truncate"
    />
  );
}
