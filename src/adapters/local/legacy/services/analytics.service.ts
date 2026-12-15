import { analytics } from "@/data/analytics.mock";
import { respond } from "./mock-client";

export const analyticsService = { getAnalytics: () => respond(analytics) };
