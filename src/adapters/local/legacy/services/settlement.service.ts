import { settlements } from "@/data/settlements.mock";
import { ServiceError } from "@/types/domain";
import { respond } from "./mock-client";

export const settlementService = {
  getSettlements: async () => {
    for (const item of settlements) {
      if (item.gross - item.commission - item.tax - item.adjustments !== item.net) {
        throw new ServiceError(
          `Settlement ${item.id} has an invalid breakdown.`,
          "INVALID_SETTLEMENT",
        );
      }
    }
    return respond(settlements);
  },
};
