import { promotions } from "@/data/promotions.mock";
import type { Promotion } from "@/types/domain";
import { respond } from "./mock-client";

export const promotionService = {
  getPromotions: () => respond(promotions),
  createPromotion: (input: Omit<Promotion, "id">) =>
    respond({ ...input, id: `promo-${Date.now()}` }, "Promotion created."),
};
