/**
 * Configurable API base URL. FastAPI on local loopback is the development
 * default. /api/mock is explicit opt-in only.
 * Backend credentials must never be placed in NEXT_PUBLIC variables.
 */
export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1").replace(/\/$/, "");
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

export interface RequestOptions<T = unknown> {
  method?: "GET" | "POST";
  body?: unknown;
  /** Identical in-flight requests with the same key share one promise. */
  dedupeKey?: string;
  signal?: AbortSignal;
  timeoutMs?: number;
  decode?: (value: unknown, response: Response) => T;
}

export function request<T = unknown>(path: string, opts: RequestOptions<T> = {}): Promise<T> {
  const method = opts.method ?? "GET";
  // A caller-owned cancellation signal must not cancel another consumer's GET.
  const key = opts.signal ? undefined : opts.dedupeKey ?? (method === "GET" ? `GET ${path}` : undefined);
  if (key && inflight.has(key)) return inflight.get(key) as Promise<T>;

  const p = (async () => {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (opts.body !== undefined) headers["Content-Type"] = "application/json";
    const scenario = mockScenario();
    if (scenario) headers["x-mock-scenario"] = scenario;
    const controller = new AbortController();
    let timedOut = false;
    const cancel = () => controller.abort();
    opts.signal?.addEventListener("abort", cancel, { once: true });
    if (opts.signal?.aborted) cancel();
    const timer = setTimeout(() => { timedOut = true; controller.abort(); }, opts.timeoutMs ?? 20000);
    try {
      const res = await fetch(`${API_BASE_URL}${path}`, {
        method,
        headers,
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
        signal: controller.signal,
        cache: "no-store",
      });
      const text = await res.text();
      if (controller.signal.aborted) throw new DOMException("Request cancelled", "AbortError");
      let data: unknown = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        /* A malformed/non-JSON error body still retains its HTTP status. */
      }
      if (!res.ok) {
        const envelope = data && typeof data === "object" && "error" in data ? data.error : null;
        const err = envelope && typeof envelope === "object" ? envelope as Record<string, unknown> : null;
        if (res.status === 429) throw new ApiError(429, typeof err?.code === "string" ? err.code : "rate_limited",
          "Too many requests or provider allowance reached. Wait a minute before trying again. Your changes are preserved.");
        throw new ApiError(res.status,
          typeof err?.code === "string" ? err.code : `http_${res.status}`,
          typeof err?.message === "string" ? err.message : `Request failed (${res.status}).`, err?.details);
      }
      if (data === null) throw new ApiError(res.status, "invalid_response", "The service returned an unreadable response. Try again.");
      return opts.decode ? opts.decode(data, res) : data as T;
    } catch (e) {
      if (timedOut) throw new ApiError(0, "request_timeout", "The service took too long to respond. Your changes are preserved; retry when ready.");
      if (e instanceof ApiError || (e as Error).name === "AbortError") throw e;
      throw new ApiError(0, "network_error", "Couldn't reach the XICraft service. Check that the backend is running.");
    } finally {
      clearTimeout(timer);
      opts.signal?.removeEventListener("abort", cancel);
    }
  })();

  if (key) {
    inflight.set(key, p);
    p.finally(() => inflight.delete(key)).catch(() => {});
  }
  return p;
}
