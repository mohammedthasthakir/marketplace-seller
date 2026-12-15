import { z } from "zod";
import type { QueryClient } from "@tanstack/react-query";
import { api } from "../auth";
import { decode, type ApiError } from "./client";

export const uuid = z.uuid();
export const text = z.string();
export const integer = z.number().int().nonnegative();
export const decimal = z.union([z.number().finite(), z.string().regex(/^-?\d+(\.\d+)?$/)]);
export const ref = z.object({ id: uuid, name: text });
export const page = z.object({ page: integer, limit: integer, total: integer, totalPages: integer });
export const listPage = <T,>(schema: z.ZodType<T>) => z.object({ items: z.array(schema), pagination: page });
export const financePage = <T,>(schema: z.ZodType<T>) => z.object({ data: z.array(schema), page: integer, limit: integer, total: integer });
type Path = `/${string}`;
type Params = Record<string, string | number | undefined>;
export const read = async <T,>(path: Path, schema: z.ZodType<T>, signal?: AbortSignal, params?: Params) =>
  decode(await api.get(path, "seller", signal, params), schema);
export const write = (path: Path, method: "POST" | "PUT" | "PATCH" | "DELETE", body?: object) => api.write(path, method, "seller", body);
export const at = (path: Path, id: string) => `${path}/${uuid.parse(id)}` as const;
export const scoped = (sellerId: string, area: "tax-registrations" | "payout-profiles") => `${at("/seller", sellerId)}/${area}` as const;
export const reason = text.trim().min(10).max(1000);
export const days = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"] as const;
const time = text.regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const timeRange = z.discriminatedUnion("isClosed", [
  z.object({ isClosed: z.literal(true) }),
  z.object({ isClosed: z.literal(false), opensAt: time, closesAt: time }),
]).refine((entry) => entry.isClosed || entry.opensAt < entry.closesAt, "Closing time must follow opening time.");
export const hours = z.array(z.object({ dayOfWeek: z.enum(days) }).and(timeRange)).length(7)
  .refine((entries) => new Set(entries.map((entry) => entry.dayOfWeek)).size === 7, "Each weekday must occur once.");
export const branch = ref.extend({
  branchCode: text, status: z.enum(["DRAFT", "ACTIVE", "INACTIVE", "SUSPENDED", "CLOSED"]), isPrimary: z.boolean(),
  addressLine1: text, city: text, state: text, postalCode: text, countryCode: text, acceptsOrders: z.boolean().optional(),
  phone: text.nullish(), email: text.nullish(), addressLine2: text.nullish(), locality: text.nullish(),
  latitude: decimal.nullish(), longitude: decimal.nullish(), deliveryRadiusM: integer.nullish(),
  defaultPackageWeightKg: decimal.nullish(), defaultPackageLengthCm: decimal.nullish(),
  defaultPackageBreadthCm: decimal.nullish(), defaultPackageHeightCm: decimal.nullish(),
  businessLines: z.array(z.object({ isActive: z.boolean(), businessLine: ref.extend({ code: text }) })),
  operatingHours: z.array(z.object({ dayOfWeek: z.enum(days), isClosed: z.boolean(), opensAt: text.nullish(), closesAt: text.nullish() })),
  holidays: z.array(z.object({ id: uuid, holidayDate: text, reason: text.nullish(), isClosed: z.boolean(), opensAt: text.nullish(), closesAt: text.nullish() })),
});
export const branchInput = z.object({
  name: text.trim().min(2).max(180), addressLine1: text.trim().min(3).max(255),
  city: text.trim().min(2).max(120), state: text.trim().min(2).max(120), postalCode: text.trim().min(3).max(20),
  phone: text.regex(/^[6-9]\d{9}$/).optional(), email: z.email().max(255).optional(),
  addressLine2: text.max(120).optional(), locality: text.max(120).optional(), countryCode: text.regex(/^[A-Z]{2}$/).optional(),
  latitude: z.number().min(-90).max(90).optional(), longitude: z.number().min(-180).max(180).optional(),
  deliveryRadiusM: integer.min(1).max(500000).optional(),
  defaultPackageWeightKg: z.number().min(.001).max(1000).refine((n) => /^\d+(\.\d{1,3})?$/.test(String(n))).optional(),
  defaultPackageLengthCm: z.number().min(.01).max(1000).refine((n) => /^\d+(\.\d{1,2})?$/.test(String(n))).optional(),
  defaultPackageBreadthCm: z.number().min(.01).max(1000).refine((n) => /^\d+(\.\d{1,2})?$/.test(String(n))).optional(),
  defaultPackageHeightCm: z.number().min(.01).max(1000).refine((n) => /^\d+(\.\d{1,2})?$/.test(String(n))).optional(),
});
export const shipment = z.object({ id: uuid, shipmentNumber: text, status: text,
  items: z.array(z.object({ id: uuid, quantity: integer, orderItem: z.object({ id: uuid.optional(), productName: text }).optional(), orderItemId: uuid.optional() })).optional(),
  weightKg: decimal.nullish(), lengthCm: decimal.nullish(), breadthCm: decimal.nullish(), heightCm: decimal.nullish(),
  trackingNumber: text.nullish(), estimatedPickupAt: text.nullish(), estimatedDeliveryAt: text.nullish(),
  trackingEvents: z.array(z.object({ id: uuid, status: text, description: text.nullish(), occurredAt: text })).optional(),
});
const orderItem = z.object({ id: uuid, productName: text, orderedQuantity: integer, acceptedQuantity: integer.nullable(),
  cancelledQuantity: integer, fulfilledQuantity: integer });
export const order = z.object({ id: uuid, orderNumber: text, status: text, paymentStatus: text, currency: text,
  grandTotal: decimal, subtotal: decimal.optional(), discountTotal: decimal.optional(), taxTotal: decimal.optional(), deliveryFee: decimal.optional(),
  acceptanceDeadline: text.nullish(), items: z.array(orderItem), shipments: z.array(shipment) });
export const orderPage = z.object({ data: z.array(order), pagination: page });
export const returnRecord = z.object({ id: uuid, status: text, sellerOrder: z.object({ orderNumber: text }),
  items: z.array(z.object({ id: uuid, requestedQuantity: integer, approvedQuantity: integer.nullable(),
    orderItem: z.object({ productName: text, fulfilledQuantity: integer }) })) });
export const uncertain = (error: Pick<ApiError, "status">) => error.status === undefined || error.status >= 500 || error.status === 408;
export const newIntentKey = () => `seller_${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}_${Math.random().toString(36).slice(2)}`;
export const integerInput = (value: string) => /^-?\d+$/.test(value.trim()) ? Number(value) : NaN;
export const decimalInput = (value: string) => /^-?\d+(\.\d+)?$/.test(value.trim()) ? Number(value) : NaN;

export async function refreshAfterWrite(client: QueryClient, seller: string, task: () => Promise<unknown>, isCurrent: () => boolean) {
  if (await task() === false) return false;
  if (isCurrent()) await client.invalidateQueries({ queryKey: ["seller", seller] });
  return true;
}
