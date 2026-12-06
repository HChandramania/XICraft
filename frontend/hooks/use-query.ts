"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api/client";

export type QueryState<T> =
  | { status: "loading"; data?: undefined; error?: undefined }
  | { status: "success"; data: T; error?: undefined }
  | { status: "error"; data?: undefined; error: ApiError };

type Settled<T> = { key: string; data?: T; error?: ApiError };

/**
 * Minimal fetch hook. Changing `deps` shows a loading state; `refetch` keeps
 * the current data visible while refreshing; `retry` starts from loading.
 */
export function useQuery<T>(fn: (signal: AbortSignal) => Promise<T>, deps: React.DependencyList) {
  const depsKey = JSON.stringify(deps);
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const [nonce, setNonce] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const runKey = `${depsKey}#${nonce}`;

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    Promise.resolve().then(() => fn(controller.signal)).then(
      (data) => {
        if (cancelled) return;
        setSettled({ key: runKey, data });
        setRefreshing(false);
      },
      (e: unknown) => {
        if (cancelled) return;
        setSettled({ key: runKey, error: e instanceof ApiError ? e : new ApiError(0, "unknown", (e as Error).message) });
        setRefreshing(false);
      },
    );
    return () => {
      cancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runKey]);

  const sameDeps = settled?.key.slice(0, settled.key.lastIndexOf("#")) === depsKey;
  const fresh = settled?.key === runKey;
  let state: QueryState<T>;
  if (!settled || !sameDeps || (!fresh && !refreshing)) state = { status: "loading" };
  else if (settled.error && fresh) state = { status: "error", error: settled.error };
  else if (settled.data !== undefined) state = { status: "success", data: settled.data };
  else state = { status: "loading" };

  return {
    ...state,
    refreshing,
    refetch: () => {
      setRefreshing(true);
      setNonce((n) => n + 1);
    },
    retry: () => {
      setRefreshing(false);
      setNonce((n) => n + 1);
    },
  } as QueryState<T> & { refreshing: boolean; refetch: () => void; retry: () => void };
}
