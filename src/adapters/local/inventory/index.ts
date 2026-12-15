import { z } from "zod";
import { ApiError } from "../../../api/client";
import { availableStock, DEMO_META, makeMockId } from "../../../mocks/factories";
import { guardMockAccess } from "../store";

export const stockAdjustmentSchema = z.object({
  movementType: z.enum(["STOCK_RECEIVED", "MANUAL_ADJUSTMENT"]),
  quantityChange: z.number().int("Use whole units.").refine((n) => n !== 0, "Quantity change cannot be zero."),
  reason: z.string().trim().min(3, "Enter a reason (3–500 characters).").max(500),
}).refine((v) => v.movementType !== "STOCK_RECEIVED" || v.quantityChange > 0, {
  path: ["quantityChange"],
  message: "Stock received must be a positive quantity.",
});

export const inventorySettingsSchema = z.object({
  lowStockThreshold: z.number().int().min(0).max(10_000),
  priceOverride: z.number().positive().nullable(),
  compareAtPriceOverride: z.number().positive().nullable(),
});

export const localInventoryAdapter = {
  list(filters?: { branchId?: string; search?: string; stockFilter?: "ALL" | "LOW" | "OUT" }) {
    const state = guardMockAccess();
    const effectiveBranch = filters?.branchId ?? state.activeBranchId;
    const q = filters?.search?.trim().toLowerCase() ?? "";
    return state.db.inventory
      .map((inv) => {
        const product = state.db.products.find((p) => p.id === inv.productId);
        const branch = state.db.branches.find((b) => b.id === inv.branchId);
        const available = availableStock(inv);
        return {
          ...inv,
          available,
          productName: product?.name ?? "Unknown product",
          sku: product?.sku ?? "—",
          basePrice: product?.price ?? 0,
          branchName: branch?.name ?? "Branch",
          isOut: available === 0,
          isLow: available > 0 && available <= inv.lowStockThreshold,
        };
      })
      .filter((row) => {
        if (effectiveBranch && row.branchId !== effectiveBranch) return false;
        if (filters?.stockFilter === "OUT" && !row.isOut) return false;
        if (filters?.stockFilter === "LOW" && !row.isLow) return false;
        if (q && !`${row.productName} ${row.sku} ${row.branchName}`.toLowerCase().includes(q)) return false;
        return true;
      });
  },
  getById(inventoryId: string) {
    const state = guardMockAccess();
    const inv = state.db.inventory.find((i) => i.id === inventoryId);
    if (!inv) throw new ApiError("Inventory record not found.", 404);
    const product = state.db.products.find((p) => p.id === inv.productId);
    const branch = state.db.branches.find((b) => b.id === inv.branchId);
    const movements = state.db.movements.filter((m) => m.inventoryId === inventoryId);
    const requests = state.db.adjustmentRequests.filter((r) => r.inventoryId === inventoryId);
    return {
      inventory: { ...inv, available: availableStock(inv) },
      product,
      branch,
      movements,
      requests,
    };
  },
  adjustStock(inventoryId: string, input: z.infer<typeof stockAdjustmentSchema>) {
    const state = guardMockAccess();
    const parsed = stockAdjustmentSchema.parse(input);
    const current = state.db.inventory.find((i) => i.id === inventoryId);
    if (!current) throw new ApiError("Inventory item not found.", 404);
    const nextOnHand = current.quantityOnHand + parsed.quantityChange;
    if (nextOnHand < current.quantityReserved) {
      throw new ApiError(
        `Cannot reduce stock below reserved units (${current.quantityReserved} reserved, ${current.quantityOnHand} on hand).`,
        409
      );
    }
    const now = new Date().toISOString();
    state.mutateDb((db) => ({
      ...db,
      inventory: db.inventory.map((i) => (i.id === inventoryId ? { ...i, quantityOnHand: nextOnHand, updatedAt: now } : i)),
      movements: [
        {
          id: makeMockId("mov"),
          inventoryId,
          branchId: current.branchId,
          movementType: parsed.movementType,
          quantityChange: parsed.quantityChange,
          quantityAfter: nextOnHand,
          reason: parsed.reason,
          createdAt: now,
        },
        ...db.movements,
      ],
    }));
    return nextOnHand - current.quantityReserved;
  },
  updateSettings(inventoryId: string, input: z.infer<typeof inventorySettingsSchema>) {
    const state = guardMockAccess();
    const parsed = inventorySettingsSchema.parse(input);
    state.mutateDb((db) => ({
      ...db,
      inventory: db.inventory.map((i) => (i.id === inventoryId ? { ...i, ...parsed, updatedAt: new Date().toISOString() } : i)),
    }));
  },
  createAdjustmentRequest(inventoryId: string, quantityChange: number, reason: string) {
    const state = guardMockAccess();
    const current = state.db.inventory.find((i) => i.id === inventoryId);
    if (!current) throw new ApiError("Inventory item not found.", 404);
    if (!Number.isInteger(quantityChange) || quantityChange === 0) throw new ApiError("Enter a nonzero integer quantity.", 400);
    if (current.quantityOnHand + quantityChange < current.quantityReserved) {
      throw new ApiError("Adjustment request would reduce stock below reserved quantity.", 409);
    }
    const cleanReason = z.string().trim().min(3).max(500).parse(reason);
    state.mutateDb((db) => ({
      ...db,
      adjustmentRequests: [
        {
          ...DEMO_META,
          id: makeMockId("adj"),
          inventoryId,
          branchId: current.branchId,
          quantityChange,
          reason: cleanReason,
          status: "PENDING",
          createdAt: new Date().toISOString(),
        },
        ...db.adjustmentRequests,
      ],
    }));
  },
};
