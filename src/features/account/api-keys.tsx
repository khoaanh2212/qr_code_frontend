"use client";

import { RotateCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { redirectToLogin, useUser, useWorkspace } from "@/features/auth/require-session";
import { format, type Locale } from "@/i18n/config";
import { ApiError } from "@/lib/api";
import type { ApiKey, Workspace } from "@/lib/api/types";
import { ApiKeyCreate } from "./api-key-create";
import { ApiKeyList } from "./api-key-list";
import { getWorkspaceDetail, listApiKeys, type ApiKeyMessages } from "./api-keys-api";
import { PlanLink } from "./plan-link";
import { Section } from "./section";
import { Webhooks } from "./webhooks";
import type { WebhookMessages } from "./webhooks-api";

type State =
  | { kind: "loading" }
  | { kind: "no-plan" }
  | { kind: "ready"; keys: ApiKey[]; used: number; limit: number }
  | { kind: "error" };

/** The API tab: the current workspace's API keys (backend PLAN item 67). */
export function ApiKeys({ t, tw, locale }: { t: ApiKeyMessages; tw: WebhookMessages; locale: Locale }) {
  const user = useUser();
  const workspace = useWorkspace();
  if (!workspace) return null;
  // Keyed: another workspace starts from loading, never from the previous one's keys or secret.
  return <ApiKeysView key={workspace.id} t={t} tw={tw} locale={locale} workspace={workspace} hasPassword={user.has_password} />;
}

export function ApiKeysView({ t, tw, locale, workspace, hasPassword }: { t: ApiKeyMessages; tw: WebhookMessages; locale: Locale; workspace: Workspace; hasPassword: boolean }) {
  const manages = workspace.role === "owner" || workspace.role === "admin";
  const wid = workspace.id;
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!manages) return;
    const abort = new AbortController();
    const { signal } = abort;
    (async () => {
      const { workspace: detail } = await getWorkspaceDetail(wid, signal);
      const limit = detail.limits.api_requests_per_month;
      // A plan without API requests has no keys to list.
      if (limit <= 0) {
        if (!signal.aborted) setState({ kind: "no-plan" });
        return;
      }
      const { api_keys } = await listApiKeys(wid, signal);
      if (!signal.aborted) setState({ kind: "ready", keys: api_keys, used: detail.usage.api_requests_this_month ?? 0, limit });
    })().catch((err: unknown) => {
      if (signal.aborted) return;
      if (err instanceof ApiError && err.status === 401) return redirectToLogin();
      // The plan lost its API access between the two requests.
      if (err instanceof ApiError && err.code === "api_keys_not_in_plan") return setState({ kind: "no-plan" });
      setState({ kind: "error" });
    });
    return () => abort.abort();
  }, [wid, manages, attempt]);

  if (!manages) {
    return (
      <Section title={t.title} description={t.intro}>
        <p className="text-sm text-pretty text-muted">{t.notAdmin}</p>
      </Section>
    );
  }
  if (state.kind === "loading") {
    return (
      <Section title={t.title} description={t.intro}>
        <div role="status" aria-busy="true" aria-label={t.title} className="h-16 animate-pulse rounded-lg bg-foreground/5" />
      </Section>
    );
  }
  if (state.kind === "error") {
    return (
      <Section title={t.title} description={t.intro}>
        <div role="alert" className="flex flex-col items-start gap-3 text-sm">
          <p className="font-medium text-danger">{t.loadFailed}</p>
          <Button
            variant="secondary"
            onClick={() => {
              setState({ kind: "loading" });
              setAttempt((n) => n + 1);
            }}
          >
            <RotateCw aria-hidden="true" className="size-4" />
            {t.retry}
          </Button>
        </div>
      </Section>
    );
  }
  if (state.kind === "no-plan") {
    return (
      <Section title={t.title} description={t.intro}>
        <p className="text-sm text-pretty">{t.notInPlan}</p>
        <PlanLink label={t.seePlans} path="/pricing" />
      </Section>
    );
  }

  // Functional updates: a request that ends late changes the list as it is then.
  const setKeys = (next: (keys: ApiKey[]) => ApiKey[]) =>
    setState((prev) => (prev.kind === "ready" ? { ...prev, keys: next(prev.keys) } : prev));
  const number = new Intl.NumberFormat(locale);
  return (
    <>
      <ApiKeyCreate t={t} wid={wid} hasPassword={hasPassword} onCreated={(key) => setKeys((keys) => [key, ...keys.filter((k) => k.id !== key.id)])} />
      <Section title={t.listTitle}>
        <p className="font-mono text-sm text-muted tabular-nums">
          {format(t.usage, { used: number.format(state.used), limit: number.format(state.limit) })}
        </p>
        <ApiKeyList t={t} locale={locale} wid={wid} keys={state.keys} setKeys={setKeys} />
      </Section>
      {/* Webhooks need the API in the plan too (backend PLAN item 70). */}
      <Webhooks t={tw} locale={locale} wid={wid} />
    </>
  );
}
