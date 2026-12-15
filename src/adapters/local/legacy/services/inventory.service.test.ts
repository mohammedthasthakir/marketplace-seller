import { describe, expect, it } from "@jest/globals";
import { inventory } from "@/data/inventory.mock";
import { inventoryService } from "./inventory.service";

describe("inventoryService", () => {
  it("updates branch stock", async () => {
    const result = await inventoryService.adjustStock(inventory[0], "add", 5);
    expect(result.data.available).toBe(17);
  });

  it("never allows negative stock", async () => {
    await expect(inventoryService.adjustStock(inventory[1], "remove", 20)).rejects.toMatchObject({
      code: "NEGATIVE_STOCK",
    });
  });
});
