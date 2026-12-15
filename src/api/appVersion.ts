import { z } from "zod";
import { api } from "../auth";
import { ApiError } from "./client";
import { resolveConfigurationContext } from "../config/effective";

export const appVersionResponse = z.object({
  updateAvailable: z.boolean(),
  updateRequired: z.boolean(),
  installedVersion: z.string(),
  latestVersion: z.string().nullable(),
  minimumSupportedVersion: z.string().nullable(),
  downloadUrl: z.string().nullable(),
  releaseNotes: z.array(z.object({ locale: z.string(), title: z.string(), content: z.string() })),
  updateMessage: z.string().nullable(),
  forceUpdate: z.boolean(),
  rolloutEligible: z.boolean(),
});
export type AppVersionResponse = z.infer<typeof appVersionResponse>;

export function safeUpdateUrl(value: string) {
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();
    if (url.protocol !== "https:" || !hostname || url.username || url.password ||
      hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".local") ||
      /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname) || hostname.includes(":")) return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}

export async function checkAppVersion(input: {
  platform: "ANDROID" | "IOS" | "WEB";
  installedVersion: string;
  buildNumber?: string;
}) {
  const context = resolveConfigurationContext(input.platform);
  const raw = await api.post("/app-versions/check", {
    application: context.application,
    platform: context.platform,
    channel: context.channel,
    installedVersion: z.string().regex(/^[0-9A-Za-z][0-9A-Za-z.+_-]*$/).parse(input.installedVersion),
    ...(input.buildNumber ? { buildNumber: z.string().max(50).parse(input.buildNumber) } : {}),
  });
  const parsed = appVersionResponse.safeParse(raw);
  if (!parsed.success) throw new ApiError("Integration blocked: app-version response does not match the backend contract.");
  return parsed.data;
}

export async function recordUpdatePrompt(input: {
  platform: "ANDROID" | "IOS" | "WEB";
  installedVersion: string;
  latestVersion: string | null;
}) {
  const context = resolveConfigurationContext(input.platform);
  const version = z.string().min(1).max(50).regex(/^[0-9A-Za-z][0-9A-Za-z.+_-]*$/);
  await api.post("/app-versions/events", {
    application: context.application,
    platform: context.platform,
    channel: context.channel,
    installedVersion: version.parse(input.installedVersion),
    ...(input.latestVersion ? { latestVersion: z.string().min(1).max(50).parse(input.latestVersion) } : {}),
    action: "PROMPTED",
  });
}
