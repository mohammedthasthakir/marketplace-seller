import type { InventoryItem } from "@/types/domain";

export const inventory: InventoryItem[] = [
  {
    id: "inv-001",
    branchId: "branch-anna-salai",
    productId: "product-bosch-pad",
    available: 12,
    reserved: 0,
    lowStockThreshold: 5,
  },
  {
    id: "inv-002",
    branchId: "branch-anna-salai",
    productId: "product-mann-filter",
    available: 4,
    reserved: 0,
    lowStockThreshold: 5,
  },
  {
    id: "inv-003",
    branchId: "branch-anna-salai",
    productId: "product-ngk-plug",
    available: 0,
    reserved: 0,
    lowStockThreshold: 5,
  },
  {
    id: "inv-004",
    branchId: "branch-anna-salai",
    productId: "product-gabriel-shock",
    available: 8,
    reserved: 0,
    lowStockThreshold: 4,
  },
];
