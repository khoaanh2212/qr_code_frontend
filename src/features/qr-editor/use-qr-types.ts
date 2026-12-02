"use client";

import { useEffect, useState } from "react";
import { ApiError, publicApi } from "@/lib/api";
import type { QrCatalog } from "@/lib/qr/types";
import { sanitizeCatalog } from "./sanitize-catalog";

export type CatalogState =
  | { kind: "loading" }
  | { kind: "ready"; catalog: QrCatalog }
  | { kind: "error"; error: ApiError };

/**
 * Loads `GET /v1/qr/types`; `reload` retries after an error. With `initial` (the catalog the
 * page was prerendered with) it starts ready and loads nothing until a reload.
 */
export function useQrTypes(initial?: QrCatalog | null): { state: CatalogState; reload: () => void } {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ attempt: number; state: CatalogState } | null>(
    initial ? { attempt: 0, state: { kind: "ready", catalog: initial } } : null,
  );
  const prerendered = Boolean(initial);

  useEffect(() => {
    if (prerendered && attempt === 0) return;
    const abort = new AbortController();
    publicApi
      .request<QrCatalog>("/v1/qr/types", { signal: abort.signal })
      .then((catalog) => setResult({ attempt, state: { kind: "ready", catalog: sanitizeCatalog(catalog) } }))
      .catch((err: unknown) => {
        if (abort.signal.aborted) return;
        const error = err instanceof ApiError ? err : new ApiError(0, "network_error", String(err));
        setResult({ attempt, state: { kind: "error", error } });
      });
    return () => abort.abort();
  }, [attempt, prerendered]);

  // A result belongs to one attempt: after "reload" the state is loading again until it settles.
  const state: CatalogState = result && result.attempt === attempt ? result.state : { kind: "loading" };
  return { state, reload: () => setAttempt((n) => n + 1) };
}
