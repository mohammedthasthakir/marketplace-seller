import { shipments } from "@/data/shipments.mock";
import { respond } from "./mock-client";

export const shipmentService = {
  getShipment: (orderId: string) =>
    respond(shipments.find((shipment) => shipment.orderId === orderId) ?? null),
  verifyHandover: (code: string) => {
    if (code !== "4821") throw new Error("Use demo handover code 4821.");
    return respond(true, "Pickup handover verified.");
  },
};
