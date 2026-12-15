import type { ScenarioId, SellerRole } from "../factories";
import { createDeterministicSeed, type MockDatabaseSeed } from "../seed";

export interface ScenarioDescriptor {
  id: ScenarioId;
  label: string;
  summary: string;
  defaultRole: SellerRole;
  offline: boolean;
  permissionRestricted: boolean;
}

export const SCENARIOS: Record<ScenarioId, ScenarioDescriptor> = {
  NORMAL: {
    id: "NORMAL",
    label: "Normal Marketplace",
    summary: "40 products, 50 stock rows (with low & out-of-stock), 40 orders, 20 shipments, 12 returns, 12 settlements, 5 holds.",
    defaultRole: "OWNER",
    offline: false,
    permissionRestricted: false,
  },
  HIGH_VOLUME: {
    id: "HIGH_VOLUME",
    label: "High-Volume Stress",
    summary: "65 products, 75 inventory records, 80 orders, 35 shipments, and 50 notifications.",
    defaultRole: "OWNER",
    offline: false,
    permissionRestricted: false,
  },
  EMPTY: {
    id: "EMPTY",
    label: "Empty Seller Account",
    summary: "Zero products, offers, orders, shipments, returns, settlements, holds, or tickets to verify empty states.",
    defaultRole: "OWNER",
    offline: false,
    permissionRestricted: false,
  },
  PERMISSION_DENIED: {
    id: "PERMISSION_DENIED",
    label: "Restricted Staff Role (403)",
    summary: "Simulates SELLER_STAFF access where owner-only team, payout, GST, and profile mutations are blocked with 403.",
    defaultRole: "SELLER_STAFF",
    offline: false,
    permissionRestricted: true,
  },
  OFFLINE: {
    id: "OFFLINE",
    label: "Offline Simulation",
    summary: "Simulates network disconnection so screens display clear offline error states and retry controls.",
    defaultRole: "OWNER",
    offline: true,
    permissionRestricted: false,
  },
};

export function buildScenarioDataset(scenario: ScenarioId): MockDatabaseSeed {
  if (scenario === "HIGH_VOLUME") {
    return createDeterministicSeed({
      products: 65,
      inventory: 75,
      orders: 80,
      shipments: 35,
      notifications: 50,
    });
  }
  const base = createDeterministicSeed();
  if (scenario === "EMPTY") {
    return {
      ...base,
      products: [],
      offers: [],
      inventory: [],
      movements: [],
      adjustmentRequests: [],
      orders: [],
      shipments: [],
      returns: [],
      settlements: [],
      holds: [],
      supportConversations: [],
      notifications: [],
      reviews: [],
    };
  }
  return base;
}
