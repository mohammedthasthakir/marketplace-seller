import { describe, expect, it, jest } from "@jest/globals";
import {
  createEffectiveConfigurationService,
  effectiveConfigurationSchema,
  getSearchSettings,
  resolveConfigurationContext,
  type ConfigurationContext,
} from "./effective";

const context: ConfigurationContext = {
  application: "SELLER_APP",
  platform: "WEB",
  channel: "STAGING",
  locale: "en-IN",
};

function response(settings: Record<string, unknown> = {}) {
  return {
    version: "v7",
    application: context.application,
    platform: context.platform,
    channel: context.channel,
    locale: context.locale,
    settings,
    features: { "offers.create": true },
    ui: {},
    uiMetadata: {},
    campaigns: [],
    experiments: [],
  };
}

describe("effective public configuration", () => {
  it("uses only the runtime's public context and rejects invalid deployment context", () => {
    expect(resolveConfigurationContext("WEB", undefined, "STAGING")).toEqual(context);
    expect(resolveConfigurationContext("IOS", undefined, undefined).platform).toBe("IOS");
    expect(() => resolveConfigurationContext("ANDROID", undefined, "UNKNOWN")).toThrow("Invalid public configuration context");
    expect(() => resolveConfigurationContext("WEB", "x".repeat(51), "PRODUCTION")).toThrow("Invalid public configuration context");
  });

  it("deduplicates requests, sends the ETag, and retains the body after 304", async () => {
    const fetch = jest.fn(async (_context: ConfigurationContext, etag?: string) => etag
      ? { status: 304 as const, data: undefined, etag }
      : { status: 200, data: response(), etag: '"v7"' });
    const service = createEffectiveConfigurationService(fetch);

    const [first, concurrent] = await Promise.all([service.refresh(context), service.refresh(context)]);
    expect(first).toEqual(concurrent);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(context, undefined);
    await expect(service.refresh(context)).resolves.toEqual(first);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch).toHaveBeenLastCalledWith(context, '"v7"');
    expect(service.getCached(context)).toEqual(first);
  });

  it("never forwards untrusted identity fields even if a caller supplies them", async () => {
    const fetch = jest.fn(async () => ({ status: 200, data: response(), etag: undefined }));
    const service = createEffectiveConfigurationService(fetch);
    const withIdentity = { ...context, userId: "user", sellerId: "other", role: "OWNER" };
    await service.refresh(withIdentity);
    expect(fetch).toHaveBeenCalledWith(context, undefined);
  });

  it("does not cache malformed or mismatched configuration", async () => {
    const service = createEffectiveConfigurationService(async () => ({
      status: 200,
      data: { ...response(), platform: "IOS" },
      etag: '"wrong-context"',
    }));
    await expect(service.refresh(context)).rejects.toThrow("does not match the requested contract");
    expect(service.getCached(context)).toBeUndefined();
    expect(effectiveConfigurationSchema.safeParse({ ...response(), features: { enabled: "yes" } }).success).toBe(false);
  });

  it("keeps the last-known-good public configuration available after an offline refresh failure", async () => {
    let unavailable = false;
    const service = createEffectiveConfigurationService(async () => {
      if (unavailable) throw new Error("offline");
      return { status: 200, data: response(), etag: '"v7"' };
    });
    const first = await service.refresh(context);
    unavailable = true;
    await expect(service.refresh(context)).rejects.toThrow("offline");
    expect(service.getCached(context)).toEqual(first);
  });

  it("applies bounded public search values and safe defaults", () => {
    expect(getSearchSettings()).toEqual({
      maximumPageSize: 50,
      pageSize: 20,
      minimumCharacters: 1,
      debounceMs: 300,
    });
    expect(getSearchSettings(effectiveConfigurationSchema.parse(response({
      "search.max_page_size": 5,
      "search.default_page_size": 20,
      "search.minimum_characters": 3,
      "search.debounce_ms": 8_000,
    })))).toEqual({
      maximumPageSize: 5,
      pageSize: 5,
      minimumCharacters: 3,
      debounceMs: 300,
    });

  });

  it("does not interpret unsupported remote UI or its nested content as search settings", () => {
    const configuration = effectiveConfigurationSchema.parse({ ...response(),
      ui: { dashboard: { component: "Unsupported", version: 999, props: { script: "unsafe" } } },
    });
    expect(getSearchSettings(configuration)).toEqual(getSearchSettings());
  });
});
