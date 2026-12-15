import type { AppNotification } from "@/types/domain";

export const notifications: AppNotification[] = [
  {
    id: "notice-001",
    title: "New order PL-10482",
    message: "Accept within 10 minutes to avoid automatic cancellation.",
    read: false,
    createdAt: "2025-06-26T10:42:00+05:30",
  },
  {
    id: "notice-002",
    title: "Low stock alert",
    message: "MANN Engine Oil Filter has 4 units at Anna Salai.",
    read: false,
    createdAt: "2025-06-26T09:10:00+05:30",
  },
];
