import { orders } from "@/data/orders.mock";
import { returns } from "@/data/returns.mock";
import type { ReturnRequest } from "@/types/domain";
import { ServiceError } from "@/types/domain";
import { respond } from "./mock-client";

export const returnsService = {
  getReturns: () => respond(returns),
  createReturn(input: Omit<ReturnRequest, "id" | "status">) {
    if (!orders.some((order) => order.id === input.orderId))
      throw new ServiceError("A valid order is required.", "ORDER_NOT_FOUND");
    return respond(
      { ...input, id: `PL-RT-${Date.now()}`, status: "action_required" as const },
      "Return request created.",
    );
  },
};
