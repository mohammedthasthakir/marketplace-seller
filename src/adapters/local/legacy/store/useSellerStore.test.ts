import { beforeEach, describe, expect, it } from "@jest/globals";
import { useSellerStore } from "./useSellerStore";
import AsyncStorage from "@react-native-async-storage/async-storage";

describe("seller store workflows", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    useSellerStore.getState().resetDemo();
  });

  it("persists a branch stock adjustment across product and inventory state", () => {
    useSellerStore.getState().adjustStock("product-mann-filter", 3);

    const state = useSellerStore.getState();
    expect(
      state.inventory.find(
        (item) =>
          item.branchId === state.activeBranchId && item.productId === "product-mann-filter",
      )?.available,
    ).toBe(3);
    expect(state.notifications[0].title).toBe("Low stock alert");
  });

  it("accepts an order and updates order, inventory and notifications together", async () => {
    await useSellerStore.getState().acceptOrder("PL-10482");

    const state = useSellerStore.getState();
    expect(state.orders.find((order) => order.id === "PL-10482")?.status).toBe("accepted");
    expect(state.inventory.find((item) => item.productId === "product-bosch-pad")?.reserved).toBe(
      2,
    );
    expect(state.notifications[0].title).toContain("PL-10482 accepted");
  });
});
