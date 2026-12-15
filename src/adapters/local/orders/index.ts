import { z } from "zod";
import { ApiError } from "../../../api/client";
import { makeMockId, type OrderStatus, type TimelineEvent } from "../../../mocks/factories";
import { guardMockAccess } from "../store";

export function demoEvent(status: string, note: string): TimelineEvent {
  return { id: makeMockId("event"), status, note, actor: "Demo seller", at: new Date().toISOString() };
}

const transitions = {
  accept: ["PENDING_SELLER_ACCEPTANCE", "ACCEPTED"],
  reject: ["PENDING_SELLER_ACCEPTANCE", "REJECTED"],
  process: ["ACCEPTED", "PROCESSING"],
  pack: ["PROCESSING", "PACKED"],
  ready: ["PACKED", "READY_FOR_PICKUP"],
} as const satisfies Record<string, readonly [OrderStatus, OrderStatus]>;

export const localOrdersAdapter = {
  actions(status: OrderStatus) {
    return (Object.keys(transitions) as (keyof typeof transitions)[]).filter((key) => transitions[key][0] === status);
  },
  transition(id: string, action: keyof typeof transitions, input?: { reason?: string; quantities?: Record<string, number> }) {
    const state = guardMockAccess();
    const order = state.db.orders.find((row) => row.id === id);
    if (!order) throw new ApiError("Order not found.", 404);
    const [from, to] = transitions[action];
    if (order.status === to) return order;
    if (order.status !== from) throw new ApiError("This action is not allowed in the current order status.", 409);
    const reason = action === "reject" ? z.string().trim().min(3, "Enter a rejection reason.").max(500).parse(input?.reason ?? "") : undefined;
    const items = order.items.map((item) => {
      if (action === "accept") return { ...item, acceptedQuantity: item.orderedQuantity };
      if (action !== "pack") return item;
      const count = input?.quantities?.[item.id];
      if (count === undefined || !Number.isInteger(count) || count < 0 || count > item.acceptedQuantity) {
        throw new ApiError(`Enter whole packed units from 0 to ${item.acceptedQuantity} for ${item.sellerSku}.`, 400);
      }
      return { ...item, fulfilledQuantity: count };
    });
    if (action === "pack" && !items.some((item) => item.fulfilledQuantity > 0)) throw new ApiError("Pack at least one unit.", 400);
    const updated = { ...order, status: to, items, ...(reason ? { rejectionReason: reason, rejectionIdempotencyKey: `${id}:reject` } : {}), timeline: [...order.timeline, demoEvent(to, reason ?? "Order updated locally.")] };
    state.mutateDb((db) => ({ ...db, orders: db.orders.map((row) => row.id === id ? updated : row) }));
    return updated;
  },
};
