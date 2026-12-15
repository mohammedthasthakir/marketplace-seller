import axios from "axios";
import { z } from "zod";
import { tokenVault } from "../adapters/tokenVault";
import { APP_CONFIG } from "../config/app-config";

const configured = process.env.EXPO_PUBLIC_API_BASE_URL?.trim() ||
  "https://partlane-uat-api.onrender.com/api/v1";
const apiRoot = (configured.replace(/\/+$/, "").endsWith("/api/v1")
  ? configured.replace(/\/+$/, "")
  : `${configured.replace(/\/+$/, "")}/api/v1`);
const transport = axios.create({ timeout: 20_000, withCredentials: false });
export const tokenPair = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
});
const stored = tokenPair.extend({ scope: z.enum(["customer", "seller"]) });
type Session = z.infer<typeof stored>;

const messages: Record<number, string> = {
  400: "The API did not accept the supplied fields. Check your entries and try again.",
  401: "Authentication was not accepted. Verify your credentials or sign in again.",
  403: "This account does not have permission for this action.",
  404: "The requested record or API route was not found.",
  409: "The server reported a conflict. Refresh before attempting the action again.",
  422: "The API did not accept the supplied fields. Check your entries and try again.",
  429: "Too many attempts. Wait before trying again.",
};

export class ApiError extends Error {
  constructor(message: string, readonly status?: number, readonly retryAfter?: number, readonly requestId?: string) {
    super(message);
    this.name = "ApiError";
  }
}

function failure(error: unknown, showValidation = false) {
  if (!axios.isAxiosError(error)) return new ApiError("The request could not be completed.");
  const status = error.response?.status;
  const retry = error.response?.headers["retry-after"];
  const candidate = error.response?.headers["x-request-id"] ?? error.response?.data?.requestId;
  const requestId = typeof candidate === "string" && /^[a-zA-Z0-9_-]{8,100}$/.test(candidate) ? candidate : undefined;
  const seconds = typeof retry === "string" && retry.trim()
    ? (/^\d+$/.test(retry) ? Number(retry) : Math.ceil((Date.parse(retry) - Date.now()) / 1000))
    : undefined;
  const validation = (showValidation || status === 409) && (status === 400 || status === 409 || status === 422)
    ? z.union([z.string().min(1), z.array(z.string().min(1)).min(1)]).safeParse(error.response?.data?.message)
    : undefined;
  const validationMessage = validation?.success
    ? (Array.isArray(validation.data) ? validation.data.join("\n") : validation.data)
    : undefined;
  return new ApiError(
    status ? validationMessage ?? messages[status] ?? "The API returned an unexpected error."
      : error.code === "ERR_CANCELED" ? "The request was cancelled."
      : error.code === "ECONNABORTED" ? "The request timed out. Check the current state before repeating an action."
      : "Cannot reach the API. Check connectivity and, in browsers, the API’s allowed origins.",
    status,
    seconds !== undefined && Number.isFinite(seconds) ? Math.max(0, seconds) : undefined,
    requestId,
  );
}

export function validApiRoot(root: string, development: boolean) {
  if (/^https:\/\/[^/?#@\\\s]+(?:\/[^?#\\\s]*)?$/.test(root)) return true;
  return development && /^http:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]{1,5})?(?:\/[^?#\\\s]*)?$/i.test(root);
}

export function decode<T>(raw: unknown, schema: z.ZodType<T>): T {
  const direct = schema.safeParse(raw);
  if (direct.success) return direct.data;
  const envelope = z.object({ success: z.literal(true), data: z.unknown() }).safeParse(raw);
  if (envelope.success) {
    const parsed = schema.safeParse(envelope.data.data);
    if (parsed.success) return parsed.data;
  }
  throw new ApiError("Integration blocked: this response does not match the available API contract.");
}

export function queryParameters(query?: Record<string, string | number | boolean | null | undefined>) {
  return Object.fromEntries(Object.entries(query ?? {}).filter(([, value]) =>
    value !== undefined && value !== null && (typeof value !== "string" || Boolean(value.trim())) &&
    (typeof value !== "number" || Number.isFinite(value))));
}

export function createApi(onInvalid: () => void, options?: { enableRemoteApi?: boolean; onSessionChange?: () => void }) {
  const remoteEnabled = options?.enableRemoteApi ?? APP_CONFIG.enableRemoteApi;
  let active: Session | null = null;
  let epoch = 0;
  let writes = Promise.resolve();
  let flight: { epoch: number; task: Promise<void> } | undefined;
  function persist(action: () => Promise<void>) {
    const write = writes.then(action);
    writes = write.catch(() => {});
    return write;
  }
  async function clear() {
    epoch++;
    active = null;
    options?.onSessionChange?.();
    await persist(() => tokenVault.clear());
  }

  async function send(path: `/${string}`, method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE", data?: unknown, signal?: AbortSignal, access?: string, query?: Parameters<typeof queryParameters>[0], showValidation = false) {
    if (!remoteEnabled) {
      throw new ApiError("Remote backend calls are disabled while APP_CONFIG.dataMode is MOCK.", 503);
    }
    if (!validApiRoot(apiRoot, __DEV__) ||
      !/^\/[a-zA-Z0-9/_-]+$/.test(path)) throw new ApiError("Invalid API configuration. Use HTTPS, or localhost HTTP in development.");
    try {
      const response = await transport.request<unknown>({
        url: apiRoot + path, method, data, signal, params: queryParameters(query),
        headers: access ? { Authorization: `Bearer ${access}` } : {},
      });
      const rejected = z.object({ success: z.literal(false), statusCode: z.number() }).safeParse(response.data);
      if (rejected.success) {
        const status = rejected.data.statusCode;
        throw new ApiError(messages[status] ?? "The API rejected the request.", status);
      }
      return response.data;
    } catch (error) {
      throw error instanceof ApiError ? error : failure(error, showValidation);
    }
  }

  async function getConditional(
    path: `/${string}`,
    query: Parameters<typeof queryParameters>[0],
    etag?: string,
    signal?: AbortSignal,
    access?: string,
  ) {
    if (!remoteEnabled) {
      throw new ApiError("Remote backend calls are disabled while APP_CONFIG.dataMode is MOCK.", 503);
    }
    if (!validApiRoot(apiRoot, __DEV__) ||
      !/^\/[a-zA-Z0-9/_-]+$/.test(path)) throw new ApiError("Invalid API configuration. Use HTTPS, or localhost HTTP in development.");
    try {
      const response = await transport.request<unknown>({
        url: apiRoot + path,
        method: "GET",
        signal,
        params: queryParameters(query),
        headers: { ...(etag ? { "If-None-Match": etag } : {}), ...(access ? { Authorization: `Bearer ${access}` } : {}) },
        validateStatus: (status) => status === 304 || (status >= 200 && status < 300),
      });
      const header = response.headers?.etag ?? response.headers?.ETag;
      const responseEtag = typeof header === "string" && header.length > 0 ? header : undefined;
      if (response.status === 304) return { status: 304 as const, data: undefined, etag: responseEtag };
      const rejected = z.object({ success: z.literal(false), statusCode: z.number() }).safeParse(response.data);
      if (rejected.success) {
        const status = rejected.data.statusCode;
        throw new ApiError(messages[status] ?? "The API rejected the request.", status);
      }
      return { status: response.status, data: response.data, etag: responseEtag };
    } catch (error) {
      throw error instanceof ApiError ? error : failure(error);
    }
  }

  async function refresh(session: Session, version: number) {
    if (version !== epoch || !active) throw new ApiError("Your session changed. Sign in again.");
    if (active !== session) return;
    if (flight?.epoch === version) return flight.task;
    const task = (async () => {
      try {
        const pair = decode(await send("/auth/token/refresh", "POST", { refreshToken: session.refreshToken }), tokenPair);
        if (version !== epoch) throw new ApiError("Your session changed. Sign in again.");
        const next = { ...pair, scope: session.scope };
        await persist(() => tokenVault.write(JSON.stringify(next)));
        if (version === epoch) active = next;
      } catch (error) {
        if (version === epoch && (!(error instanceof ApiError) || [400, 401, 403, 422].includes(error.status ?? 0) ||
          error.message.startsWith("Integration blocked"))) {
          const removal = clear();
          onInvalid();
          await removal;
        }
        throw error;
      }
    })();
    flight = { epoch: version, task };
    try { await task; }
    finally { if (flight?.task === task) flight = undefined; }
  }

  return {
    clear,
    async restore() {
      const version = epoch;
      const raw = await tokenVault.read();
      if (raw && version === epoch) {
        let decoded: unknown;
        try { decoded = JSON.parse(raw); } catch { /* discard invalid stored data */ }
        const parsed = stored.safeParse(decoded);
        if (parsed.success) {
          active = parsed.data;
          options?.onSessionChange?.();
        }
        else await clear();
      }
      return active?.scope;
    },
    async start(session: Session) {
      const version = ++epoch;
      active = null;
      options?.onSessionChange?.();
      await persist(() => tokenVault.write(JSON.stringify(session)));
      if (version === epoch) active = session;
    },
    post: (path: `/${string}`, body?: unknown, signal?: AbortSignal) => send(path, "POST", body, signal),
    getPublic: (path: `/${string}`, signal?: AbortSignal) => send(path, "GET", undefined, signal),
    getPublicConditional: (path: `/${string}`, query: Parameters<typeof queryParameters>[0], etag?: string, signal?: AbortSignal) =>
      getConditional(path, query, etag, signal),
    async getSellerConditional(path: `/${string}`, query: Parameters<typeof queryParameters>[0], etag?: string, signal?: AbortSignal) {
      const session = active;
      const version = epoch;
      if (!session || session.scope !== "seller") throw new ApiError("Sign in with the required account type.", 401);
      let result: Awaited<ReturnType<typeof getConditional>>;
      try {
        result = await getConditional(path, query, etag, signal, session.accessToken);
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 401 || signal?.aborted) throw error;
        await refresh(session, version);
        if (!active || version !== epoch || signal?.aborted) throw new ApiError("Session changed or request cancelled.");
        const rotated = active;
        try {
          result = await getConditional(path, query, etag, signal, rotated.accessToken);
        } catch (retryError) {
          if (retryError instanceof ApiError && retryError.status === 401 && version === epoch && active === rotated) {
            const removal = clear();
            onInvalid();
            await removal;
          }
          throw retryError;
        }
      }
      if (version !== epoch) throw new ApiError("Your session changed. Sign in again.");
      return result;
    },
    async write(path: `/${string}`, method: "POST" | "PATCH" | "PUT" | "DELETE", scope: Session["scope"], body?: unknown, signal?: AbortSignal, options?: { showValidation?: boolean }) {
      if (!active || active.scope !== scope) throw new ApiError("Sign in with the required account type.", 401);
      const session = active;
      const version = epoch;
      let result: unknown;
      try {
        result = await send(path, method, body, signal, session.accessToken, undefined, options?.showValidation);
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 401 || signal?.aborted) throw error;
        await refresh(session, version);
        if (!active || version !== epoch || signal?.aborted) throw new ApiError("Session changed or request cancelled.");
        const rotated = active;
        try {
          result = await send(path, method, body, signal, rotated.accessToken, undefined, options?.showValidation);
        } catch (retryError) {
          if (retryError instanceof ApiError && retryError.status === 401 && version === epoch && active === rotated) {
            const removal = clear();
            onInvalid();
            await removal;
          }
          throw retryError;
        }
      }
      if (epoch !== version) throw new ApiError("Your session changed. Refresh to check the outcome.");
      return result;
    },
    inspectSeller: (accessToken: string) => send("/auth/me", "GET", undefined, undefined, accessToken),
    async get(path: `/${string}`, scope: Session["scope"], signal?: AbortSignal, query?: Parameters<typeof queryParameters>[0]) {
      const session = active;
      const version = epoch;
      if (!session || session.scope !== scope) throw new ApiError("Sign in with the required account type.", 401);
      let raw: unknown;
      try { raw = await send(path, "GET", undefined, signal, session.accessToken, query); }
      catch (error) {
        if (!(error instanceof ApiError) || error.status !== 401 || signal?.aborted) throw error;
        await refresh(session, version);
        if (!active || version !== epoch || signal?.aborted) throw new ApiError("Session changed or request cancelled.");
        const rotated = active;
        try { raw = await send(path, "GET", undefined, signal, rotated.accessToken, query); }
        catch (retryError) {
          if (retryError instanceof ApiError && retryError.status === 401 && version === epoch && active === rotated) {
            const removal = clear();
            onInvalid();
            await removal;
          }
          throw retryError;
        }
      }
      if (version !== epoch) throw new ApiError("Your session changed. Sign in again.");
      return raw;
    },
    async logout() {
      const session = active;
      const removal = clear();
      await removal;
      if (session) await send("/auth/logout", "POST", { refreshToken: session.refreshToken });
    },
  };
}
