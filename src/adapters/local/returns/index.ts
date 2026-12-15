import { z } from "zod";
import { ApiError } from "../../../api/client";
import { DEMO_META, makeMockId, type ReturnRecord } from "../../../mocks/factories";
import { demoEvent } from "../orders";
import { guardMockAccess } from "../store";

const count = z.number().int().nonnegative();
const inspection = z.object({ received: count, refundable: count, restockable: count, note: z.string().trim().max(500) });
export type Inspection = z.infer<typeof inspection>;

export const localReturnsAdapter = {
  update(id: string, action: "approve" | "reject" | "inspect" | "refund", input?: { reason?: string; approval?: Record<string, number>; inspection?: Record<string, Inspection> }) {
    const state = guardMockAccess();
    const row = state.db.returns.find((entry) => entry.id === id);
    if (!row) throw new ApiError("Return not found.", 404);
    const expected = action === "inspect" ? "APPROVED" : action === "refund" ? "INSPECTED" : "REQUESTED";
    if (row.status !== expected || (action === "refund" && row.simulatedRefundStatus !== "SIMULATED_PENDING")) throw new ApiError("This action is not allowed for the current return status.", 409);
    let updated: ReturnRecord = { ...row };
    if (action === "reject") updated = { ...row, status: "REJECTED", decisionReason: z.string().trim().min(3, "Enter a rejection reason.").max(500).parse(input?.reason ?? ""), simulatedRefundStatus: "NOT_APPLICABLE" };
    if (action === "approve") {
      const items = row.items.map((item) => {
        const approvedQuantity = count.max(item.requestedQuantity).parse(input?.approval?.[item.id]);
        return { ...item, approvedQuantity };
      });
      if (!items.some((item) => item.approvedQuantity > 0)) throw new ApiError("Approve at least one unit or reject the request.", 400);
      updated = { ...row, status: "APPROVED", items };
    }
    if (action === "inspect") {
      const items = row.items.map((item) => {
        const data = inspection.parse(input?.inspection?.[item.id]);
        if (data.received > (item.approvedQuantity ?? 0) || data.refundable > data.received || data.restockable > data.received) throw new ApiError(`Check approved, received, refundable and restockable units for ${item.sellerSku}.`, 400);
        return { ...item, receivedQuantity: data.received, refundableQuantity: data.refundable, restockableQuantity: data.restockable, inspectionNote: data.note };
      });
      const order = state.db.orders.find((entry) => entry.id === row.orderId);
      const estimatedRefundAmount = items.reduce((sum, item) => {
        const line = order?.items.find((entry) => entry.id === item.orderItemId);
        return sum + (line ? line.lineTotal / line.orderedQuantity * item.refundableQuantity : 0);
      }, 0);
      const refundable = items.some((item) => item.refundableQuantity > 0);
      updated = { ...row, items, estimatedRefundAmount: Math.round(estimatedRefundAmount * 100) / 100, status: refundable ? "INSPECTED" : "NO_REFUND_REQUIRED", simulatedRefundStatus: refundable ? "SIMULATED_PENDING" : "NOT_APPLICABLE" };
    }
    if (action === "refund") updated.simulatedRefundStatus = "SIMULATED_PROCESSED";
    updated.timeline = [...row.timeline, demoEvent(action === "refund" ? updated.simulatedRefundStatus : updated.status, updated.decisionReason ?? "Return updated locally.")];
    state.mutateDb((db) => {
      const inventory = [...db.inventory];
      const movements = [...db.movements];
      if (action === "inspect") for (const item of updated.items) {
        if (!item.restockableQuantity) continue;
        const productId = db.orders.find((order) => order.id === row.orderId)?.items.find((line) => line.id === item.orderItemId)?.productId;
        if (!productId) continue;
        const index = inventory.findIndex((entry) => entry.branchId === row.branchId && entry.productId === productId);
        const at = new Date().toISOString();
        const current = inventory[index] ?? { ...DEMO_META, id: makeMockId("inv"), branchId: row.branchId, productId, quantityOnHand: 0, quantityReserved: 0, lowStockThreshold: 5, priceOverride: null, compareAtPriceOverride: null, sellerConfirmationRequired: false };
        const adjusted = { ...current, quantityOnHand: current.quantityOnHand + item.restockableQuantity, updatedAt: at };
        if (index < 0) inventory.unshift(adjusted); else inventory[index] = adjusted;
        movements.unshift({ id: makeMockId("mov"), inventoryId: adjusted.id, branchId: row.branchId, movementType: "RETURN_RESTOCK", quantityChange: item.restockableQuantity, quantityAfter: adjusted.quantityOnHand, reason: row.returnNumber, createdAt: at });
      }
      return { ...db, inventory, movements, returns: db.returns.map((entry) => entry.id === id ? updated : entry) };
    });
    return updated;
  },
};
