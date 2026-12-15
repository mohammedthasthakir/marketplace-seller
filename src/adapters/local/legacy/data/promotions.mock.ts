import type { Promotion } from "@/types/domain";

export const promotions: Promotion[] = [
  {
    id: "promo-001",
    name: "Monsoon Service Sale",
    discountPercent: 10,
    productIds: ["product-bosch-pad", "product-mann-filter"],
    branchIds: ["branch-anna-salai"],
    status: "active",
  },
];
