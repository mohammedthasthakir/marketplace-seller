import { z } from "zod";
import { api } from "../auth";
import { ApiError } from "../api/client";

export const configurationPlatforms = ["ANDROID", "IOS", "WEB"] as const;
export const configurationChannels = ["DEVELOPMENT", "STAGING", "PRODUCTION"] as const;

export const configurationContextSchema = z.object({
  application: z.literal("SELLER_APP"),
  platform: z.enum(configurationPlatforms),
  channel: z.enum(configurationChannels),
  locale: z.string().trim().min(1),
  environment: z.string().trim().min(1).max(50).optional(),
});
export type ConfigurationContext = z.infer<typeof configurationContextSchema>;

export const effectiveConfigurationSchema = z.object({
  version: z.string().min(1),
  application: z.literal("SELLER_APP"),
  platform: z.enum(configurationPlatforms),
  channel: z.enum(configurationChannels),
  locale: z.string().min(1),
  settings: z.record(z.string(), z.unknown()),
  features: z.record(z.string(), z.boolean()),
  ui: z.record(z.string(), z.unknown()),
  uiMetadata: z.record(z.string(), z.unknown()),
  campaigns: z.array(z.object({ key: z.string(), name: z.string(), content: z.unknown() })),
  experiments: z.array(z.object({ key: z.string(), variants: z.unknown() })),
});
export type EffectiveConfiguration = z.infer<typeof effectiveConfigurationSchema>;

export type ConfigurationSnapshot = {
  configuration: EffectiveConfiguration;
  etag?: string;
};

type ConditionalResponse = Awaited<ReturnType<typeof api.getPublicConditional>>;
type FetchConfiguration = (
  context: ConfigurationContext,
  etag?: string,
) => Promise<ConditionalResponse>;

function contextKey(context: ConfigurationContext) {
  return JSON.stringify(configurationContextSchema.parse(context));
}

export function resolveConfigurationContext(
  platform: ConfigurationContext["platform"],
  environment = process.env.EXPO_PUBLIC_APP_ENVIRONMENT,
  channel = process.env.EXPO_PUBLIC_APP_CHANNEL,
): ConfigurationContext {
  const parsed = configurationContextSchema.safeParse({
    application: "SELLER_APP",
    platform,
    channel: channel?.trim() || "PRODUCTION",
    locale: "en-IN",
    environment: environment?.trim() || undefined,
  });
  if (!parsed.success) throw new ApiError("Invalid public configuration context.");
  return parsed.data;
}

export function createEffectiveConfigurationService(
  fetchConfiguration: FetchConfiguration = async (context, etag) => api.getPublicConditional(
    "/configuration/v2/effective",
    context,
    etag,
  ),
) {
  const cache = new Map<string, ConfigurationSnapshot>();
  const flights = new Map<string, Promise<ConfigurationSnapshot>>();

  function getCached(context: ConfigurationContext) {
    return cache.get(contextKey(context));
  }

  function refresh(context: ConfigurationContext): Promise<ConfigurationSnapshot> {
    const safeContext = configurationContextSchema.parse(context);
    const key = contextKey(safeContext);
    const existing = flights.get(key);
    if (existing) return existing;

    const request = (async () => {
      const previous = cache.get(key);
      const response = await fetchConfiguration(safeContext, previous?.etag);
      if (response.status === 304) {
        if (!previous) throw new ApiError("Configuration returned 304 without a cached response.");
        const snapshot = { ...previous, etag: response.etag ?? previous.etag };
        cache.set(key, snapshot);
        return snapshot;
      }

      const parsed = effectiveConfigurationSchema.safeParse(response.data);
      if (!parsed.success ||
        parsed.data.application !== safeContext.application ||
        parsed.data.platform !== safeContext.platform ||
        parsed.data.channel !== safeContext.channel ||
        parsed.data.locale !== safeContext.locale) {
        throw new ApiError("Integration blocked: effective configuration does not match the requested contract.");
      }
      const snapshot = { configuration: parsed.data, etag: response.etag };
      cache.set(key, snapshot);
      return snapshot;
    })();

    flights.set(key, request);
    void request.finally(() => {
      if (flights.get(key) === request) flights.delete(key);
    }).catch(() => {});
    return request;
  }

  return { refresh, getCached };
}

const integerSetting = (value: unknown, fallback: number, minimum: number, maximum: number) =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= minimum && value <= maximum
    ? value
    : fallback;

export function getSearchSettings(configuration?: EffectiveConfiguration) {
  const settings = configuration?.settings ?? {};
  const maximumPageSize = integerSetting(settings["search.max_page_size"], 50, 1, 100);
  const configuredPageSize = integerSetting(settings["search.default_page_size"], 20, 1, 100);
  return {
    maximumPageSize,
    pageSize: Math.min(configuredPageSize, maximumPageSize),
    minimumCharacters: integerSetting(settings["search.minimum_characters"], 1, 1, 120),
    debounceMs: integerSetting(settings["search.debounce_ms"], 300, 0, 5_000),
  };
}

export const effectiveConfiguration = createEffectiveConfigurationService();
