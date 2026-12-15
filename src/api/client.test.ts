import { beforeEach, describe, expect, it, jest } from "@jest/globals";

const mockRequest = jest.fn();
jest.mock("axios", () => ({
  __esModule: true,
  default: {
    create: () => ({ request: (...args: unknown[]) => mockRequest(...args) }),
    isAxiosError: (error: unknown) => Boolean(error && typeof error === "object" && "response" in error),
  },
}));
const request = mockRequest;
jest.mock("../adapters/tokenVault", () => {
  let value: string | null = null;
  return { tokenVault: { read: async () => value, write: async (next: string) => { value = next; }, clear: async () => { value = null; } } };
});

import { ApiError, createApi, decode, tokenPair, validApiRoot } from "./client";
import { tokenVault } from "../adapters/tokenVault";
import { phoneSchema } from "../auth";

beforeEach(async () => {
  request.mockReset();
  await tokenVault.clear();
});

describe("Partlane API transport", () => {
  it("allows local HTTP only during development and never accepts lookalike or credential-bearing hosts", () => {
    expect(validApiRoot("http://localhost:3000/api/v1", true)).toBe(true);
    expect(validApiRoot("http://127.0.0.1:3000/api/v1", true)).toBe(true);
    expect(validApiRoot("http://[::1]:3000/api/v1", true)).toBe(true);
    expect(validApiRoot("http://localhost:3000/api/v1", false)).toBe(false);
    expect(validApiRoot("http://localhost.example.com:3000/api/v1", true)).toBe(false);
    expect(validApiRoot("http://localhost@evil.example/api/v1", true)).toBe(false);
    expect(validApiRoot("http://192.168.1.1:3000/api/v1", true)).toBe(false);
    expect(validApiRoot("https://api.example.com/api/v1", false)).toBe(true);
    expect(validApiRoot("https://user@api.example.com/api/v1", false)).toBe(false);
  });

  it("blocks remote network calls by default when APP_CONFIG.enableRemoteApi is false", async () => {
    const defaultApi = createApi(jest.fn());
    await expect(defaultApi.getPublic("/health")).rejects.toMatchObject({ status: 503 });
    expect(request).not.toHaveBeenCalled();
  });

  it("validates Indian numbers and rejects undocumented envelopes", () => {
    expect(phoneSchema.safeParse("+919876543210").success).toBe(false);
    expect(phoneSchema.safeParse("9876543210").success).toBe(true);
    expect(() => decode({ data: { accessToken: "a", refreshToken: "b" } }, tokenPair)).toThrow("Integration blocked");
  });

  it("never calls the seller scope with applicant credentials", async () => {
    const api = createApi(jest.fn(), { enableRemoteApi: true });
    await api.start({ scope: "customer", accessToken: "applicant", refreshToken: "rotation" });
    await expect(api.get("/seller/dashboard", "seller")).rejects.toMatchObject({ status: 401 });
    expect(request).not.toHaveBeenCalled();
  });

  it("rotates both tokens once for concurrent GET failures", async () => {
    const api = createApi(jest.fn(), { enableRemoteApi: true });
    await api.start({ scope: "customer", accessToken: "old", refreshToken: "old-refresh" });
    let refreshCalls = 0;
    request.mockImplementation(async ({ url, headers, data }) => {
      if (url.endsWith("/auth/token/refresh")) {
        refreshCalls++;
        expect(headers).toEqual({});
        expect(data).toEqual({ refreshToken: "old-refresh" });
        return { data: { accessToken: "new", refreshToken: "new-refresh" } };
      }
      if (headers.Authorization === "Bearer old") throw { response: { status: 401, headers: {} } };
      expect(headers.Authorization).toBe("Bearer new");
      return { data: { user: {} } };
    });
    await Promise.all([api.get("/auth/me", "customer"), api.get("/auth/me", "customer")]);
    expect(refreshCalls).toBe(1);
    expect(JSON.parse((await tokenVault.read())!)).toEqual({ scope: "customer", accessToken: "new", refreshToken: "new-refresh" });
  });

  it("clears a rejected refresh and never replays a POST", async () => {
    const invalid = jest.fn();
    const api = createApi(invalid, { enableRemoteApi: true });
    await api.start({ scope: "customer", accessToken: "old", refreshToken: "old-refresh" });
    request.mockRejectedValue({ response: { status: 401, headers: {} } });
    await expect(api.post("/auth/otp/verify", {})).rejects.toBeInstanceOf(ApiError);
    expect(request).toHaveBeenCalledTimes(1);
    await expect(api.get("/auth/me", "customer")).rejects.toMatchObject({ status: 401 });
    expect(request).toHaveBeenCalledTimes(3);
    expect(invalid).toHaveBeenCalledTimes(1);
    expect(await tokenVault.read()).toBeNull();
  });

  it("refreshes and retries an authenticated write once", async () => {
    const api = createApi(jest.fn(), { enableRemoteApi: true });
    await api.start({ scope: "customer", accessToken: "old", refreshToken: "old-refresh" });
    let refreshCalls = 0;
    request.mockImplementation(async ({ url, headers }) => {
      if (url.endsWith("/auth/token/refresh")) {
        refreshCalls++;
        return { data: { accessToken: "new", refreshToken: "new-refresh" } };
      }
      if (headers.Authorization === "Bearer old") throw { response: { status: 401, headers: {} } };
      expect(headers.Authorization).toBe("Bearer new");
      return { data: { accepted: true } };
    });
    await expect(api.write("/auth/seller/select", "POST", "customer", { sellerId: "44c511a5-557b-4be1-86af-05a2cbbe43a0" })).resolves.toEqual({ accepted: true });
    expect(refreshCalls).toBe(1);
  });

  it("honours Retry-After without displaying backend messages that may contain sensitive values", async () => {
    request.mockRejectedValue({ response: { status: 429, headers: { "retry-after": "18" }, data: { message: "private value" } } });
    await expect(createApi(jest.fn(), { enableRemoteApi: true }).post("/auth/otp/request", {}))
      .rejects.toMatchObject({ status: 429, retryAfter: 18, message: "Too many attempts. Wait before trying again." });
  });

  it("surfaces backend conflict messages without hardcoding private limits", async () => {
    request.mockRejectedValue({
      response: { status: 409, headers: {}, data: { message: ["The seller has reached the configured branch limit."] } },
    });
    await expect(createApi(jest.fn(), { enableRemoteApi: true }).post("/seller/branches", {}))
      .rejects.toMatchObject({ status: 409, message: "The seller has reached the configured branch limit." });
  });

  it("supports unauthenticated conditional public GETs and preserves 304 responses", async () => {
    const api = createApi(jest.fn(), { enableRemoteApi: true });
    const context = { application: "SELLER_APP", platform: "WEB", channel: "STAGING", locale: "en-IN" };
    request.mockResolvedValueOnce({ status: 200, data: { version: "v1" }, headers: { etag: '"v1"' } });
    await expect(api.getPublicConditional("/configuration/effective", context))
      .resolves.toEqual({ status: 200, data: { version: "v1" }, etag: '"v1"' });
    expect(request).toHaveBeenLastCalledWith(expect.objectContaining({
      url: expect.stringMatching(/\/configuration\/effective$/),
      method: "GET",
      params: context,
      headers: {},
    }));

    request.mockResolvedValueOnce({ status: 304, data: "", headers: { etag: '"v1"' } });
    await expect(api.getPublicConditional("/configuration/effective", context, '"v1"'))
      .resolves.toEqual({ status: 304, data: undefined, etag: '"v1"' });
    expect(request).toHaveBeenLastCalledWith(expect.objectContaining({ headers: { "If-None-Match": '"v1"' } }));
  });

  it("retries seller conditional requests with rotated tokens and discards results after a session change", async () => {
    const api = createApi(jest.fn(), { enableRemoteApi: true });
    await api.start({ scope: "seller", accessToken: "old", refreshToken: "refresh" });
    request.mockImplementation(async ({ url, headers }) => {
      if (url.endsWith("/auth/token/refresh")) return { data: { accessToken: "new", refreshToken: "new-refresh" } };
      if (headers.Authorization === "Bearer old") throw { response: { status: 401, headers: {} } };
      expect(headers).toEqual({ Authorization: "Bearer new", "If-None-Match": '"v1"' });
      return { status: 304, data: "", headers: {} };
    });
    await expect(api.getSellerConditional("/seller/configuration/effective", { platform: "WEB" }, '"v1"'))
      .resolves.toEqual({ status: 304, data: undefined, etag: undefined });
    let finish!: (value: unknown) => void;
    request.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    const pending = api.getSellerConditional("/seller/configuration/effective", { platform: "WEB" });
    await api.clear();
    finish({ status: 200, data: {}, headers: {} });
    await expect(pending).rejects.toThrow("session changed");
  });
});
