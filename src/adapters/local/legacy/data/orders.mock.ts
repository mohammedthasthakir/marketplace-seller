import type { Order } from "@/types/domain";

export const orders: Order[] = [
  {
    id: "PL-10482",
    branchId: "branch-anna-salai",
    status: "new",
    paymentStatus: "paid",
    area: "Anna Nagar, Chennai",
    placedAt: "2025-06-26T10:42:00+05:30",
    acceptanceDeadline: "2025-06-26T10:52:00+05:30",
    amount: 4820,
    logisticsConfirmed: false,
    lines: [
      {
        productId: "product-bosch-pad",
        name: "Bosch Front Brake Pad Set",
        sku: "BP-BOS-0148",
        quantity: 2,
        unitPrice: 1899,
      },
      {
        productId: "product-mann-filter",
        name: "MANN Engine Oil Filter",
        sku: "OF-MAN-0201",
        quantity: 2,
        unitPrice: 449,
      },
    ],
    timeline: [{ status: "new", at: "26 Jun 2025, 10:42 AM", note: "Demo order received" }],
  },
  {
    id: "PL-10479",
    branchId: "branch-anna-salai",
    status: "processing",
    paymentStatus: "paid",
    area: "Kilpauk, Chennai",
    placedAt: "2025-06-26T09:18:00+05:30",
    amount: 2199,
    logisticsConfirmed: false,
    lines: [
      {
        productId: "product-mann-filter",
        name: "MANN Engine Oil Filter",
        sku: "OF-MAN-0201",
        quantity: 2,
        unitPrice: 449,
      },
    ],
    timeline: [{ status: "processing", at: "26 Jun 2025, 9:35 AM", note: "Preparation started" }],
  },
  {
    id: "PL-10474",
    branchId: "branch-guindy",
    status: "ready_for_pickup",
    paymentStatus: "cod",
    area: "T. Nagar, Chennai",
    placedAt: "2025-06-25T18:05:00+05:30",
    amount: 3450,
    logisticsConfirmed: false,
    lines: [
      {
        productId: "product-gabriel-shock",
        name: "Gabriel Rear Shock Absorber",
        sku: "SA-GAB-0112",
        quantity: 1,
        unitPrice: 2690,
      },
    ],
    timeline: [
      { status: "ready_for_pickup", at: "26 Jun 2025, 8:05 AM", note: "Packed and ready" },
    ],
  },
];
