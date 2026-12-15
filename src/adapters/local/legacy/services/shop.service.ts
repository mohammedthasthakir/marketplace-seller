import { shops } from "@/data/shops.mock";
import { respond } from "./mock-client";

export const shopService = {
  getShop: () => respond(shops[0]),
  updateShop: (patch: Partial<(typeof shops)[number]>) =>
    respond({ ...shops[0], ...patch }, "Shop updated."),
};
