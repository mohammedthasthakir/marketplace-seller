import { useEffect } from "react";
import { AppState } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { api, useAccess } from "../auth";
import { ApiError } from "../api/client";
import { effectiveConfigurationSchema, resolveConfigurationContext, type ConfigurationContext } from "./effective";

const limitsSchema = z.object({
  "seller.branch.max_count": z.number().int().min(1).max(500).optional(),
  "seller.staff.max_count": z.number().int().min(1).max(1000).optional(),
  "seller.catalogue.max_active_offers": z.number().int().min(1).max(1_000_000).optional(),
});
export const sellerConfigurationSchema = effectiveConfigurationSchema.extend({
  branchId: z.uuid().nullable(),
  limits: limitsSchema,
});
export type SellerConfiguration = z.infer<typeof sellerConfigurationSchema>;
type Snapshot = { configuration: SellerConfiguration; environment?: string; etag?: string };

export async function fetchSellerConfiguration(
  context: ConfigurationContext,
  branchId?: string,
  previous?: Snapshot,
  signal?: AbortSignal,
): Promise<Snapshot> {
  const parsedBranch = branchId ? z.uuid().parse(branchId) : undefined;
  if (previous && (previous.configuration.application !== context.application ||
    previous.configuration.platform !== context.platform ||
    previous.configuration.channel !== context.channel ||
    previous.configuration.locale !== context.locale ||
    previous.configuration.branchId !== (parsedBranch ?? null) ||
    previous.environment !== context.environment)) {
    throw new ApiError("Seller configuration cache context does not match the request.");
  }
  const response = await api.getSellerConditional("/seller/configuration/effective", {
    platform: context.platform,
    channel: context.channel,
    locale: context.locale,
    environment: context.environment,
    branchId: parsedBranch,
  }, previous?.etag, signal);
  if (response.status === 304) {
    if (!previous) throw new ApiError("Seller configuration returned 304 without a cached response.");
    return { ...previous, etag: response.etag ?? previous.etag };
  }
  const parsed = sellerConfigurationSchema.safeParse(response.data);
  if (!parsed.success || parsed.data.application !== context.application ||
    parsed.data.platform !== context.platform || parsed.data.channel !== context.channel ||
    parsed.data.locale !== context.locale || parsed.data.branchId !== (parsedBranch ?? null)) {
    throw new ApiError("Integration blocked: seller configuration does not match the requested contract.");
  }
  return { configuration: parsed.data, environment: context.environment, etag: response.etag };
}

export function useSellerConfiguration(platform: ConfigurationContext["platform"], branchId?: string) {
  const sellerId = useAccess((state) => state.sellerId);
  const sessionEpoch = useAccess((state) => state.sessionEpoch);
  const client = useQueryClient();
  let context: ConfigurationContext | undefined;
  let contextError: string | undefined;
  try { context = resolveConfigurationContext(platform); }
  catch (error) { contextError = error instanceof Error ? error.message : "Invalid configuration context."; }
  const key = ["seller-configuration", sessionEpoch, sellerId, branchId ?? null, context ?? null] as const;
  const query = useQuery({
    queryKey: key,
    enabled: Boolean(sellerId && context),
    queryFn: ({ signal }) => {
      if (!context) throw new ApiError("Invalid configuration context.");
      return fetchSellerConfiguration(context, branchId, client.getQueryData<Snapshot>(key), signal);
    },
    staleTime: 60_000,
    refetchInterval: 300_000,
    refetchIntervalInBackground: false,
    retry: false,
    gcTime: 300_000,
  });
  const refetch = query.refetch;
  useEffect(() => {
    if (!sellerId || !context) return;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refetch();
    });
    return () => subscription.remove();
  }, [sellerId, sessionEpoch, branchId, context?.platform, context?.channel, context?.locale, context?.environment, refetch]);

  return {
    configuration: query.isError ? undefined : query.data?.configuration,
    error: contextError ?? (query.error instanceof Error ? query.error.message : undefined),
    loading: query.isFetching,
    refresh: query.refetch,
  };
}
