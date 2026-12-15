import { z } from "zod";
import { api } from "../auth";
import { ApiError } from "./client";

const id = z.uuid();
const note = z.string().trim().min(10).max(1000);
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const delta = z.number().int().min(-Number.MAX_SAFE_INTEGER).max(Number.MAX_SAFE_INTEGER).refine((value) => value !== 0);
const money = z.number().min(0.01).max(999999999999.99).refine((value) => /^\d+(?:\.\d{1,2})?$/.test(String(value)));
export const policy = z.object({
  returnWindowDays: count.max(90),
  replacementWindowDays: count.max(365),
  warrantyMonths: count.max(120),
  returnTerms: z.string().trim().min(1).max(1000).optional(),
  replacementTerms: z.string().trim().min(1).max(1000).optional(),
  warrantyTerms: z.string().trim().min(1).max(1000).optional(),
});
export const offerStatus = z.enum(["DRAFT", "PENDING_REVIEW", "ACTIVE", "REJECTED", "PAUSED", "ARCHIVED"]);
export const offerCreate = z.object({
  productId: id,
  sellerSku: z.string().trim().min(1).max(100),
  price: money,
  compareAtPrice: money.optional(),
  titleOverride: z.string().trim().min(1).max(250).optional(),
  descriptionOverride: z.string().trim().min(1).max(10000).optional(),
  condition: z.enum(["NEW", "REFURBISHED", "USED"]).optional(),
  afterSalesPolicy: policy,
});
export const updateOffer = offerCreate.omit({ productId: true, condition: true }).partial().extend({ compareAtPrice: money.nullish() });
export function offerActions(status: z.infer<typeof offerStatus>): ("submit" | "pause" | "resume" | "archive")[] {
  if (status === "DRAFT") return ["submit", "archive"];
  if (status === "ACTIVE") return ["pause"];
  if (status === "PAUSED") return ["resume", "archive"];
  return status === "REJECTED" ? ["archive"] : [];
}

export const orderRejection = z.object({
  idempotencyKey: z.string().min(10).max(180).regex(/^[A-Za-z0-9_-]+$/),
  reasonDetails: note.optional(),
});
export const stockChange = z.object({
  quantityChange: delta,
  movementType: z.enum(["STOCK_RECEIVED", "MANUAL_ADJUSTMENT"]),
  reason: z.string().trim().min(3).max(500),
}).refine((body) => body.movementType !== "STOCK_RECEIVED" || body.quantityChange > 0, { message: "Stock received must increase the quantity." });

export const shipmentCreate = z.object({
  items: z.array(z.object({ orderItemId: id, quantity: count.min(1) })).min(1),
  weightKg: z.number().positive().optional(),
  lengthCm: z.number().positive().optional(),
  breadthCm: z.number().positive().optional(),
  heightCm: z.number().positive().optional(),
}).refine((value) => {
  const dimensions = [value.weightKg, value.lengthCm, value.breadthCm, value.heightCm];
  return dimensions.every((part) => part !== undefined) || dimensions.every((part) => part === undefined);
}, { message: "Provide all dimensions and weight, or omit all four." });

export const taxCreate = z.object({
  gstin: z.string().regex(/^[0-9A-Z]{15}$/),
  effectiveFrom: z.iso.date(),
  effectiveTo: z.iso.date().optional(),
  legalName: z.string().trim().min(1).optional(),
}).refine((value) => !value.effectiveTo || value.effectiveTo >= value.effectiveFrom, { message: "End date must not precede the start date." });

export const payoutCreate = z.object({
  providerCode: z.string().trim().min(1),
  beneficiaryReference: z.string().trim().min(1),
  accountHolderName: z.string().trim().min(1).optional(),
  maskedAccountNumber: z.string().regex(/^[Xx*•]{2,}[0-9]{2,4}$/, "Use only an already masked account number.").optional(),
  bankIfsc: z.string().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/).optional(),
  isDefault: z.boolean().optional(),
});

export const returnInspection = z.object({
  items: z.array(z.object({
    returnRequestItemId: id,
    receivedQuantity: count,
    refundableQuantity: count,
    restockableQuantity: count,
    inspectionNote: z.string().trim().min(1).optional(),
  }).refine((row) => row.refundableQuantity <= row.receivedQuantity && row.restockableQuantity <= row.receivedQuantity,
    { message: "Refundable and restockable quantities must each be within the received quantity." })).min(1),
});

export function stockAfterDelta(onHand: number, reserved: number, change: number) {
  const next = count.parse(onHand) + delta.parse(change);
  if (!Number.isSafeInteger(next) || next < count.parse(reserved)) throw new ApiError("The adjustment would reduce stock below the reserved quantity.");
  return next;
}

export function rejectionIntent(key: string, reasonDetails?: string) {
  // The caller must generate a new key for a new intent. This immutable object
  // is reused unchanged if the operator deliberately retries the same rejection.
  return Object.freeze(orderRejection.parse({ idempotencyKey: key, reasonDetails }));
}

export const sellerWrites = {
  createOffer: (input: z.infer<typeof offerCreate>) => api.write("/seller/catalogue/offers", "POST", "seller", offerCreate.parse(input)),
  updateOffer: (offerId: string, input: z.infer<typeof updateOffer>) =>
    api.write(`/seller/catalogue/offers/${id.parse(offerId)}`, "PATCH", "seller", updateOffer.parse(input)),
  offerAction: (offerId: string, action: "submit" | "pause" | "resume" | "archive") =>
    api.write(`/seller/catalogue/offers/${id.parse(offerId)}/${action}`, "POST", "seller"),
  adjustStock: (inventoryId: string, input: z.infer<typeof stockChange>, stock: { onHand: number; reserved: number }) => {
    const body = stockChange.parse(input);
    stockAfterDelta(stock.onHand, stock.reserved, body.quantityChange);
    return api.write(`/seller/inventory/${id.parse(inventoryId)}/stock`, "PATCH", "seller", body);
  },
  rejectOrder: (orderId: string, intent: ReturnType<typeof rejectionIntent>) =>
    api.write(`/seller/orders/${id.parse(orderId)}/reject`, "POST", "seller", orderRejection.parse(intent)),
  requestShipment: (orderId: string, input: z.infer<typeof shipmentCreate>) =>
    api.write(`/seller/orders/${id.parse(orderId)}/shipments`, "POST", "seller", shipmentCreate.parse(input)),
  inspectReturn: (returnId: string, input: z.infer<typeof returnInspection>) =>
    api.write(`/seller/returns/${id.parse(returnId)}/inspect`, "POST", "seller", returnInspection.parse(input)),
};
