import type { StaffMember } from "@/types/domain";

export const staff: StaffMember[] = [
  {
    id: "staff-001",
    name: "Priya Kumar",
    phone: "+91 98840 28421",
    role: "Shop Manager",
    branchIds: ["branch-anna-salai"],
    permissions: ["orders.manage", "inventory.manage", "products.view"],
    status: "active",
  },
  {
    id: "staff-002",
    name: "Dinesh Babu",
    phone: "+91 98408 33104",
    role: "Inventory Executive",
    branchIds: ["branch-guindy"],
    permissions: ["inventory.manage", "products.view"],
    status: "active",
  },
];
