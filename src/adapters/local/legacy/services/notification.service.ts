import { notifications } from "@/data/notifications.mock";
import { respond } from "./mock-client";

export const notificationService = {
  getNotifications: () => respond(notifications),
  markAllRead: () =>
    respond(
      notifications.map((item) => ({ ...item, read: true })),
      "All notifications marked read.",
    ),
};
