export type DataMode = "MOCK" | "REMOTE";

export function resolveDataMode(value: string | undefined): DataMode {
  if (value === undefined || value === "" || value === "REMOTE") return "REMOTE";
  if (value === "MOCK") return "MOCK";
  throw new Error("EXPO_PUBLIC_DATA_MODE must be REMOTE or MOCK.");
}

const dataMode = resolveDataMode(process.env.EXPO_PUBLIC_DATA_MODE);

export const APP_CONFIG = {
  dataMode,
  enableMockData: dataMode === "MOCK",
  enableRemoteApi: dataMode === "REMOTE",
  appName: "Partlane Seller",
  appVersion: "1.0.0-mock",
  demoNotice: "DEMO MODE · DEVELOPMENT DATA — All records, verifications, payouts, and shipments are simulated locally.",
} as const;

export function assertMockMode() {
  if (APP_CONFIG.dataMode !== "MOCK" || !APP_CONFIG.enableMockData) {
    throw new Error("Mock data adapter is disabled by APP_CONFIG.");
  }
}
