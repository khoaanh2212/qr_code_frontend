"use client";

import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { localizePath, splitLocale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { ApiError, sessionApi } from "@/lib/api";
import type { MeResponse, User, Workspace } from "@/lib/api/types";
import { clearSignedIn, markSignedIn } from "@/lib/session-hint";
import { pickWorkspace, readRememberedWorkspace, rememberWorkspace } from "./workspaces";

interface Session {
  user: User;
  workspaces: Workspace[];
  /** The workspace the app works in: the one chosen in the switcher, else the account's own. */
  current: Workspace | undefined;
  /** Replaces the cached user after an update (e.g. a new display name). */
  setUser: (user: User) => void;
  /** Switches the app to another of the account's workspaces and remembers the choice. */
  select: (workspaceId: string) => void;
}

type State =
  | { kind: "loading" }
  | { kind: "ready"; user: User; workspaces: Workspace[]; currentId: string | undefined }
  | { kind: "error" };

interface Store {
  state: State;
  retry: () => void;
  setUser: (user: User) => void;
  select: (workspaceId: string) => void;
}

const StoreContext = createContext<Store | null>(null);

function toSession(store: Store): Session | null {
  const { state } = store;
  if (state.kind !== "ready") return null;
  return {
    user: state.user,
    workspaces: state.workspaces,
    current: state.workspaces.find((w) => w.id === state.currentId),
    setUser: store.setUser,
    select: store.select,
  };
}

function useSession(): Session {
  const store = useContext(StoreContext);
  const session = useMemo(() => (store ? toSession(store) : null), [store]);
  if (!session) throw new Error("must be used below a loaded <RequireSession>");
  return session;
}

/** The session once loaded, or null: for parts of the frame that render before it (the switcher). */
export function useOptionalSession(): Session | null {
  const store = useContext(StoreContext);
  return useMemo(() => (store ? toSession(store) : null), [store]);
}

/** The logged-in user; only usable below <RequireSession>. */
export function useUser(): User {
  return useSession().user;
}

/** The workspace the app works in (codes, templates, plan, team); only usable below <RequireSession>. */
export function useWorkspace(): Workspace | undefined {
  return useSession().current;
}

/** Updates the cached user after a change made through the API. */
export function useSetUser(): (user: User) => void {
  return useSession().setUser;
}

/** Full page load to the login page in the current language. */
export function redirectToLogin(): void {
  // The session is gone: the public pages' header offers "Log in" again.
  clearSignedIn();
  // The "Google is connected" marker belongs to the login that set it, not to the next one.
  const params = new URLSearchParams(window.location.search);
  params.delete("google");
  const query = params.toString();
  const here = window.location.pathname + (query ? `?${query}` : "");
  const { locale } = splitLocale(window.location.pathname);
  window.location.replace(`${localizePath(locale, "/login")}?return_to=${encodeURIComponent(here)}`);
}

/**
 * Loads the session from `GET /v1/me` once for everything below it: the app's frame (the
 * workspace switcher) and its pages. Logged-out visitors are sent to the login page with a
 * `return_to` back here. This is a convenience, not a security boundary: the API authorizes
 * every request itself, and server components under /app must not fetch per-user data.
 */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const abort = new AbortController();
    sessionApi
      .request<MeResponse>("/v1/me", { signal: abort.signal })
      .then(({ user, workspaces }) => {
        // `?? []`: an API that sends null for an empty list must not break the app.
        const list = workspaces ?? [];
        markSignedIn();
        setState({ kind: "ready", user, workspaces: list, currentId: pickWorkspace(list, readRememberedWorkspace())?.id });
      })
      .catch((err: unknown) => {
        if (abort.signal.aborted) return;
        if (err instanceof ApiError && err.status === 401) {
          redirectToLogin();
          return;
        }
        setState({ kind: "error" });
      });
    return () => abort.abort();
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ kind: "loading" });
    setAttempt((n) => n + 1);
  }, []);
  const setUser = useCallback((user: User) => setState((prev) => (prev.kind === "ready" ? { ...prev, user } : prev)), []);
  const select = useCallback((workspaceId: string) => {
    // Remembered as asked; pickWorkspace ignores an id the account does not belong to.
    rememberWorkspace(workspaceId);
    setState((prev) =>
      prev.kind === "ready" && prev.workspaces.some((w) => w.id === workspaceId) ? { ...prev, currentId: workspaceId } : prev,
    );
  }, []);
  const store = useMemo(() => ({ state, retry, setUser, select }), [state, retry, setUser, select]);
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

/**
 * Renders its children once the session is loaded: a loading line before, a retry after a
 * failure. Below a <SessionProvider> it shares that one; on its own it loads the session itself.
 */
export function RequireSession({ messages, children }: { messages: Messages["session"]; children: React.ReactNode }) {
  const store = useContext(StoreContext);
  if (!store) {
    return (
      <SessionProvider>
        <SessionGate messages={messages}>{children}</SessionGate>
      </SessionProvider>
    );
  }
  return <SessionGate messages={messages}>{children}</SessionGate>;
}

function SessionGate({ messages: t, children }: { messages: Messages["session"]; children: React.ReactNode }) {
  const store = useContext(StoreContext);
  if (!store) throw new Error("SessionGate needs a SessionProvider");
  const { state, retry } = store;
  if (state.kind === "loading") {
    return (
      <p role="status" className="p-4 text-sm">
        {t.loading}
      </p>
    );
  }
  if (state.kind === "error") {
    return (
      <div className="flex flex-col items-start gap-2 p-4 text-sm">
        <p role="alert">{t.loadFailed}</p>
        <button type="button" className="underline" onClick={retry}>
          {t.retry}
        </button>
      </div>
    );
  }
  // Keyed by the workspace: switching remounts the page, so nothing of the previous workspace
  // (its codes, folders, a half-filled form) lingers or gets sent to the new one.
  return <Fragment key={state.currentId}>{children}</Fragment>;
}
