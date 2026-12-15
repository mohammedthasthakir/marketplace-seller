import { describe, expect, it } from "@jest/globals";
import { branches } from "@/data/branches.mock";
import { inventory } from "@/data/inventory.mock";
import { orders } from "@/data/orders.mock";
import { orderService } from "./order.service";

describe("orderService", () => {
  it("accepts an eligible order and reserves every line", async () => {
    const result = await orderService.acceptOrder(
      structuredClone(orders[0]),
      "approved",
      branches.find((branch) => branch.id === orders[0].branchId)!,
      structuredClone(inventory),
    );

    expect(result.data.order.status).toBe("accepted");
    expect(
      result.data.inventory.find((item) => item.productId === "product-bosch-pad")?.reserved,
    ).toBe(2);
    expect(
      result.data.inventory.find((item) => item.productId === "product-mann-filter")?.reserved,
    ).toBe(2);
  });

  it("blocks unapproved sellers", async () => {
    await expect(
      orderService.acceptOrder(orders[0], "under_review", branches[1], inventory),
    ).rejects.toMatchObject({ code: "SELLER_NOT_APPROVED" });
  });

  it("enforces valid transitions and logistics confirmation", () => {
    expect(() => orderService.transition(orders[0], "packed")).toThrow("Cannot move an order");
    const pickedUp = { ...orders[0], status: "picked_up" as const };
    expect(() => orderService.transition(pickedUp, "completed")).toThrow("Logistics confirmation");
    expect(
      orderService.transition({ ...pickedUp, logisticsConfirmed: true }, "completed").status,
    ).toBe("completed");
  });
});
