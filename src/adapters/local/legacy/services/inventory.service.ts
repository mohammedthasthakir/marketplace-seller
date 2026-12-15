import type { InventoryItem } from "@/types/domain";
import { ServiceError } from "@/types/domain";
import { respond } from "./mock-client";

export type StockAdjustment = "add" | "remove" | "set";

export const inventoryService = {
  async adjustStock(item: InventoryItem, mode: StockAdjustment, quantity: number) {
    if (!Number.isInteger(quantity) || quantity < 0)
      throw new ServiceError("Quantity must be a non-negative whole number.", "INVALID_QUANTITY");
    const available =
      mode === "add"
        ? item.available + quantity
        : mode === "remove"
          ? item.available - quantity
          : quantity;
    if (available < 0) throw new ServiceError("Stock cannot become negative.", "NEGATIVE_STOCK");
    if (available < item.reserved)
      throw new ServiceError(
        "Available stock cannot be below reserved stock.",
        "BELOW_RESERVED_STOCK",
      );
    return respond({ ...item, available }, "Branch stock updated.");
  },
};
