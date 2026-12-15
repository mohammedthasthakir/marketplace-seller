import { APP_CONFIG } from "../config/app-config";

// Adapter selection is explicit and centrally controlled via APP_CONFIG.
// Remote failures never silently fall back to local mock data.
export const developmentEnabled = APP_CONFIG.enableMockData;

export function activeDataAdapter(): "local" | "remote" | "unavailable" {
  if (APP_CONFIG.dataMode === "MOCK") {
    return APP_CONFIG.enableMockData ? "local" : "unavailable";
  }
  return APP_CONFIG.enableRemoteApi ? "remote" : "unavailable";
}

export function adapterFor(route: "seller" | "development") {
  if (APP_CONFIG.dataMode === "MOCK") {
    return APP_CONFIG.enableMockData ? "local" : "unavailable";
  }
  return route === "seller" ? (APP_CONFIG.enableRemoteApi ? "remote" : "unavailable") : "unavailable";
}
