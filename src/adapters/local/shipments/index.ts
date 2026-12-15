import { z } from "zod";
import { ApiError } from "../../../api/client";
import { DEMO_META, makeMockId, type ShipmentRecord } from "../../../mocks/factories";
import { demoEvent } from "../orders";
import { guardMockAccess } from "../store";

export const packageSchema = z.object({
  weightKg: z.number().positive().max(1000),
  lengthCm: z.number().positive().max(1000),
  breadthCm: z.number().positive().max(1000),
  heightCm: z.number().positive().max(1000),
});

export const localShipmentsAdapter = {
  create(orderId: string, input: z.infer<typeof packageSchema>) {
    const state = guardMockAccess();
    const order = state.db.orders.find((row) => row.id === orderId);
    if (!order || order.status !== "READY_FOR_PICKUP") throw new ApiError("Select an order ready for pickup.", 409);
    const existing = state.db.shipments.find((row) => row.orderId === orderId);
    if (existing) throw new ApiError("A package already exists for this demo order.", 409);
    const items = order.items.filter((item) => item.fulfilledQuantity > 0).map((item) => ({ orderItemId: item.id, productName: item.productName, quantity: item.fulfilledQuantity }));
    if (!items.length) throw new ApiError("Pack the order before creating a shipment.", 409);
    const id = makeMockId("pkg");
    const row: ShipmentRecord = {
      ...DEMO_META, ...packageSchema.parse(input), id, orderId, orderNumber: order.orderNumber, branchId: order.branchId, items,
      shipmentNumber: `PKG-${id.slice(-5).toUpperCase()}`, status: "PENDING", simulatedCarrier: "Partlane Courier (simulated)", trackingNumber: "",
      createdAt: new Date().toISOString(), estimatedPickupAt: new Date(Date.now() + 86_400_000).toISOString(),
      estimatedDeliveryAt: new Date(Date.now() + 3 * 86_400_000).toISOString(), timeline: [demoEvent("PENDING", "Demo package created.")],
    };
    state.mutateDb((db) => ({ ...db, shipments: [row, ...db.shipments] }));
    return row;
  },
  advance(id: string, simulateFailure = false) {
    const state = guardMockAccess();
    const row = state.db.shipments.find((item) => item.id === id);
    if (!row) throw new ApiError("Shipment not found.", 404);
    const booking = row.status === "PENDING" || row.status === "BOOKING_FAILED";
    const status = booking ? (simulateFailure ? "BOOKING_FAILED" : "BOOKING_REQUESTED") : row.status === "BOOKING_REQUESTED" ? "PICKED_UP" : row.status === "PICKED_UP" ? "IN_TRANSIT" : row.status === "IN_TRANSIT" ? "DELIVERED" : null;
    if (!status) throw new ApiError("This shipment has no remaining transitions.", 409);
    const note = status === "BOOKING_FAILED" ? "Simulated courier capacity unavailable." : "Simulated courier update.";
    state.mutateDb((db) => ({
      ...db,
      shipments: db.shipments.map((item) => item.id === id ? { ...item, status, failureReason: status === "BOOKING_FAILED" ? note : undefined, trackingNumber: status === "BOOKING_REQUESTED" ? `SIM-${id.slice(-8).toUpperCase()}` : item.trackingNumber, timeline: [...item.timeline, demoEvent(status, note)] } : item),
      orders: db.orders.map((order) => order.id === row.orderId && ((status === "PICKED_UP" && order.status === "READY_FOR_PICKUP") || (status === "DELIVERED" && order.status === "SHIPPED"))
        ? { ...order, status: status === "DELIVERED" ? "DELIVERED" : "SHIPPED", timeline: [...order.timeline, demoEvent(status === "DELIVERED" ? "DELIVERED" : "SHIPPED", note)] } : order),
    }));
  },
};
