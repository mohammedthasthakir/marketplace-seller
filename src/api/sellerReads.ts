import { z } from "zod";
import { api } from "../auth";
import { decode } from "./client";
import { offerStatus, policy } from "./workspace";

const count = z.number().int().nonnegative();
const counts = z.record(z.string(), count);
const decimal = z.union([z.number().finite(), z.string().regex(/^-?\d+(?:\.\d+)?$/)]);
export const periodDays = z.number().int().min(1).max(365);
export const dashboardDto = z.looseObject({
  period: z.looseObject({ from: z.string(), to: z.string(), days: periodDays }),
  orders: z.looseObject({ byStatus: counts, placedInPeriod: count, pendingAcceptance: count, readyForPickup: count }),
  sales: z.looseObject({ paidOrders: count, grossValue: decimal.nullable() }),
  pendingActions: z.looseObject({ returnRequests: count, inventoryAdjustmentRequests: count, offersPendingReview: count, offersRejected: count }),
  inventory: z.looseObject({ outOfStock: count, lowStock: count }),
  offers: z.looseObject({ byStatus: counts }),
  payouts: z.looseObject({
    settlementsByStatus: z.record(z.string(), z.object({ count, netAmount: decimal.nullable() })),
    awaitingPayoutCount: count,
    lastPaidSettlement: z.object({ settlementNumber: z.string(), netAmount: decimal, currency: z.string(), paidAt: z.iso.datetime().nullable() }).nullable(),
    activeHolds: z.object({ count, amount: decimal.nullable() }),
  }),
});

export async function getDashboard(days = 30, signal?: AbortSignal) {
  return decode(await api.get("/seller/dashboard", "seller", signal, { days: periodDays.parse(days) }), dashboardDto);
}

const pagination = z.object({ page: z.number().int().min(1).default(1), limit: z.number().int().min(1).max(100).default(20) });
export const productFilters = pagination.extend({
  search: z.string().trim().optional(),
  businessLineCode: z.string().trim().optional(),
  categoryId: z.uuid().optional(),
  brandId: z.uuid().optional(),
});
export const offerFilters = pagination.extend({ status: offerStatus.optional() });

const pageShape = z.looseObject({ page: z.number().int().positive(), limit: z.number().int().positive(), total: count, totalPages: count });
const product = z.looseObject({ id: z.uuid(), name: z.string(), sku: z.string(), shortDescription: z.string().nullish() });
export const offerRecord = z.looseObject({ id: z.uuid(), product, sellerSku: z.string(), price: decimal, currency: z.string(), status: offerStatus,
  titleOverride: z.string().nullish(), descriptionOverride: z.string().nullish(), compareAtPrice: decimal.nullable(), afterSalesPolicy: policy.nullable(),
});
export const getProducts = async (filters: z.input<typeof productFilters>, signal?: AbortSignal) =>
  decode(await api.get("/seller/catalogue/products", "seller", signal, productFilters.parse(filters)),
    z.looseObject({ items: z.array(product), pagination: pageShape }));
export const getOffers = async (filters: z.input<typeof offerFilters>, signal?: AbortSignal) =>
  decode(await api.get("/seller/catalogue/offers", "seller", signal, offerFilters.parse(filters)),
    z.looseObject({ items: z.array(offerRecord), pagination: pageShape }));

export const notificationPreference = z.object({
  channel: z.enum(["IN_APP", "PUSH", "EMAIL", "SMS"]),
  category: z.enum(["TRANSACTIONAL", "SECURITY", "MARKETING", "SUPPORT", "SYSTEM"]),
  enabled: z.boolean(),
});
export const updateNotificationPreference = (input: z.input<typeof notificationPreference>) =>
  api.write("/notifications/preferences", "PUT", "seller", notificationPreference.parse(input));
