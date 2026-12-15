import type { Branch, InventoryItem, Order, OrderStatus, SellerStatus } from "@/types/domain";
import { ServiceError } from "@/types/domain";
import { respond } from "./mock-client";

const transitions: Record<OrderStatus, OrderStatus[]> = {
  new: ["accepted", "rejected", "cancelled"],
  accepted: ["processing", "cancelled"],
  processing: ["packed", "cancelled"],
  packed: ["ready_for_pickup"],
  ready_for_pickup: ["picked_up"],
  picked_up: ["completed"],
  completed: [],
  rejected: [],
  cancelled: [],
};

function transition(order: Order, next: OrderStatus): Order {
  if (!transitions[order.status].includes(next)) {
    throw new ServiceError(
      `Cannot move an order from ${order.status} to ${next}.`,
      "INVALID_ORDER_TRANSITION",
    );
  }
  if (next === "completed" && !order.logisticsConfirmed) {
    throw new ServiceError(
      "Logistics confirmation is required before completion.",
      "LOGISTICS_CONFIRMATION_REQUIRED",
    );
  }
  return {
    ...order,
    status: next,
    timeline: [
      ...order.timeline,
      { status: next, at: "Just now", note: `Demo status changed to ${next.replace(/_/g, " ")}` },
    ],
  };
}

export const orderService = {
  transition,
  async acceptOrder(
    order: Order,
    sellerStatus: SellerStatus,
    branch: Branch,
    inventory: InventoryItem[],
  ) {
    if (sellerStatus !== "approved")
      throw new ServiceError(
        "Seller approval is required to accept orders.",
        "SELLER_NOT_APPROVED",
      );
    if (!branch.enabled || !branch.acceptingOrders)
      throw new ServiceError("This branch is not accepting new orders.", "BRANCH_DISABLED");
    const nextInventory = inventory.map((item) => {
      const line = order.lines.find((candidate) => candidate.productId === item.productId);
      if (!line) return item;
      if (item.available - item.reserved < line.quantity)
        throw new ServiceError(
          `${line.name} does not have enough available stock.`,
          "OUT_OF_STOCK",
        );
      return { ...item, reserved: item.reserved + line.quantity };
    });
    return respond(
      { order: transition(order, "accepted"), inventory: nextInventory },
      "Order accepted and inventory reserved.",
    );
  },
  rejectOrder: (order: Order) => respond(transition(order, "rejected"), "Order rejected."),
  cancelOrder(order: Order, inventory: InventoryItem[]) {
    const nextInventory = inventory.map((item) => {
      const line = order.lines.find((candidate) => candidate.productId === item.productId);
      return line ? { ...item, reserved: Math.max(0, item.reserved - line.quantity) } : item;
    });
    return respond(
      { order: transition(order, "cancelled"), inventory: nextInventory },
      "Order cancelled and reservations released.",
    );
  },
};
