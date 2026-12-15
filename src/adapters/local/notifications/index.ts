import type { NotificationCategory } from "../../../mocks/factories";
import { guardMockAccess } from "../store";

export const localNotificationsAdapter = {
  markRead(id?: string) {
    const state = guardMockAccess();
    const at = new Date().toISOString();
    state.mutateDb((db) => ({ ...db, notifications: db.notifications.map((row) => (!id || id === row.id) && !row.readAt ? { ...row, readAt: at } : row) }));
  },
  preference(category: NotificationCategory, enabled: boolean) {
    const state = guardMockAccess();
    state.mutateDb((db) => {
      const matches = (row: (typeof db.notificationPreferences)[number]) => row.category === category && row.channel === "IN_APP";
      const notificationPreferences = db.notificationPreferences.some(matches)
        ? db.notificationPreferences.map((row) => matches(row) ? { ...row, enabled } : row)
        : [...db.notificationPreferences, { category, channel: "IN_APP" as const, enabled }];
      return { ...db, notificationPreferences };
    });
  },
};
