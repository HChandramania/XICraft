import type { ApiErrorBody } from "@/types/api";

/**
 * Configurable API base URL. Defaults to the built-in mock backend so the
 * frontend runs standalone. Set NEXT_PUBLIC_API_BASE_URL to the FastAPI
 * service (e.g. http://localhost:8000/api) to use the real backend.
 * Provider and Gemini credentials stay server-side in the backend.
 */
export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api/mock").replace(/\/$/, "");
export const IS_MOCK = API_BASE_URL.endsWith("/api/mock");

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
  get isExpired() {
    return this.status === 410 || this.code.endsWith("_expired");
  }
  get isNetwork() {
    return this.status === 0;
  }
}

const inflight = new Map<string, Promise<unknown>>();

function mockScenario(): string | null {
  if (!IS_MOCK || typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("mock");
}

export interface RequestOptions {
  method?: "GET" | "POST";
  body?: unknown;
  /** Identical in-flight requests with the same key share one promise. */
  dedupeKey?: string;
  signal?: AbortSignal;
}

export function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const method = opts.method ?? "GET";
  const key = opts.dedupeKey ?? (method === "GET" ? `GET ${path}` : undefined);
  if (key && inflight.has(key)) return inflight.get(key) as Promise<T>;

  const p = (async () => {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (opts.body !== undefined) headers["Content-Type"] = "application/json";
    const scenario = mockScenario();
    if (scenario) headers["x-mock-scenario"] = scenario;
    let res: Response;
    try {
      res = await fetch(`${API_BASE_URL}${path}`, {
        method,
        headers,
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
        signal: opts.signal,
        cache: "no-store",
      });
    } catch (e) {
      if ((e as Error).name === "AbortError") throw e;
      throw new ApiError(0, "network_error", "Couldn't reach the XICraft service. Check that the backend is running.");
    }
    const text = await res.text();
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      /* non-JSON body */
    }
    if (!res.ok) {
      const err = (data as ApiErrorBody | null)?.error;
      throw new ApiError(res.status, err?.code ?? `http_${res.status}`, err?.message ?? `Request failed (${res.status}).`, err?.details);
    }
    return data as T;
  })();

  if (key) {
    inflight.set(key, p);
    p.finally(() => inflight.delete(key)).catch(() => {});
  }
  return p;
}
