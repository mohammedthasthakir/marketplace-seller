import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { ApiError } from "../../api/client";
import { assertMockMode } from "../../config/app-config";
import type { ScenarioId, SellerRole } from "../../mocks/factories";
import { buildScenarioDataset, SCENARIOS } from "../../mocks/scenarios";
import type { MockDatabaseSeed } from "../../mocks/seed";

export interface AppPreferencesState {
  compactTables: boolean;
  currencyDisplay: "SYMBOL" | "CODE";
  orderSoundAlertsSim: boolean;
  lowStockBanner: boolean;
  language: "English" | "Tamil (Preview)";
}

export interface MockAuthSummary {
  signedIn: boolean;
  applicantVerified: boolean;
  role: SellerRole;
  mfaStatus: "ENABLED" | "DISABLED" | "PENDING";
  passwordChangedAt: string | null;
}

export interface MockStoreState {
  hydrated: boolean;
  revision: number;
  scenario: ScenarioId;
  offlineSimulated: boolean;
  activeBranchId: string;
  auth: MockAuthSummary;
  preferences: AppPreferencesState;
  db: MockDatabaseSeed;
  setHydrated: (hydrated: boolean) => void;
  setActiveBranch: (branchId: string) => void;
  setScenario: (scenario: ScenarioId) => void;
  setOfflineSimulated: (offline: boolean) => void;
  setRole: (role: SellerRole) => void;
  resetDemoData: (scenario?: ScenarioId) => void;
  mutateDb: (updater: (current: MockDatabaseSeed) => MockDatabaseSeed) => void;
  mutateAuth: (patch: Partial<MockAuthSummary>) => void;
  mutatePreferences: (patch: Partial<AppPreferencesState>) => void;
}

// Transient in-memory secrets (never written to AsyncStorage)
let transientRecoveryCodes: string[] = [];
export const getTransientRecoveryCodes = () => transientRecoveryCodes;
export const setTransientRecoveryCodes = (codes: string[]) => {
  transientRecoveryCodes = [...codes];
};

const defaultPreferences = (): AppPreferencesState => ({
  compactTables: false,
  currencyDisplay: "SYMBOL",
  orderSoundAlertsSim: true,
  lowStockBanner: true,
  language: "English",
});

const defaultAuth = (role: SellerRole = "OWNER"): MockAuthSummary => ({
  signedIn: true,
  applicantVerified: true,
  role,
  mfaStatus: "ENABLED",
  passwordChangedAt: null,
});

export const MOCK_STORAGE_KEY = "partlane-seller-mock-db-v2";

export const useMockStorageIssue = create<{ issue: "read" | "write" | null }>(() => ({ issue: null }));
let lastSaved: string | null = null;
let writes = Promise.resolve();

export const useMockStore = create<MockStoreState>()(
  persist(
    (set) => ({
      hydrated: false,
      revision: 1,
      scenario: "NORMAL",
      offlineSimulated: false,
      activeBranchId: "",
      auth: defaultAuth("OWNER"),
      preferences: defaultPreferences(),
      db: buildScenarioDataset("NORMAL"),
      setHydrated: (hydrated) => set({ hydrated }),
      setActiveBranch: (activeBranchId) => set((s) => ({ activeBranchId, revision: s.revision + 1 })),
      setScenario: (scenario) =>
        set((state) => {
          const descriptor = SCENARIOS[scenario];
          const shouldRebuildDb =
            scenario === "EMPTY" ||
            scenario === "HIGH_VOLUME" ||
            (scenario === "NORMAL" && (state.scenario === "EMPTY" || state.scenario === "HIGH_VOLUME"));
          return {
            scenario,
            offlineSimulated: descriptor.offline,
            auth: { ...state.auth, signedIn: true, role: descriptor.defaultRole },
            db: shouldRebuildDb ? buildScenarioDataset(scenario) : state.db,
            revision: state.revision + 1,
          };
        }),
      setOfflineSimulated: (offlineSimulated) =>
        set((s) => ({
          offlineSimulated,
          scenario: offlineSimulated ? "OFFLINE" : s.scenario === "OFFLINE" ? "NORMAL" : s.scenario,
          revision: s.revision + 1,
        })),
      setRole: (role) =>
        set((s) => ({
          auth: { ...s.auth, role },
          scenario: role === "SELLER_STAFF" ? "PERMISSION_DENIED" : s.scenario === "PERMISSION_DENIED" ? "NORMAL" : s.scenario,
          revision: s.revision + 1,
        })),
      resetDemoData: (scenario = "NORMAL") => {
        transientRecoveryCodes = [];
        const descriptor = SCENARIOS[scenario];
        set((s) => ({
          scenario,
          offlineSimulated: descriptor.offline,
          activeBranchId: "",
          auth: defaultAuth(descriptor.defaultRole),
          preferences: defaultPreferences(),
          db: buildScenarioDataset(scenario),
          revision: s.revision + 1,
        }));
      },
      mutateDb: (updater) => set((s) => ({ db: updater(s.db), revision: s.revision + 1 })),
      mutateAuth: (patch) => set((s) => ({ auth: { ...s.auth, ...patch }, revision: s.revision + 1 })),
      mutatePreferences: (patch) => set((s) => ({ preferences: { ...s.preferences, ...patch }, revision: s.revision + 1 })),
    }),
    {
      name: MOCK_STORAGE_KEY,
      storage: createJSONStorage(() => ({
        async getItem(key: string) {
          await writes;
          lastSaved = await AsyncStorage.getItem(key);
          return lastSaved;
        },
        setItem(key: string, value: string) {
          writes = writes.then(async () => {
            if (!useMockStore.getState().hydrated || useMockStorageIssue.getState().issue === "read") return;
            if (value === lastSaved) {
              if (useMockStorageIssue.getState().issue === "write") useMockStorageIssue.setState({ issue: null });
              return;
            }
            try {
              await AsyncStorage.setItem(key, value);
              lastSaved = value;
              useMockStorageIssue.setState({ issue: null });
            } catch {
              useMockStorageIssue.setState({ issue: "write" });
            }
          });
          return writes;
        },
        async removeItem(key: string) {
          await writes;
          await AsyncStorage.removeItem(key);
          lastSaved = null;
        },
      })),
      partialize: (state) => ({
        scenario: state.scenario,
        offlineSimulated: state.offlineSimulated,
        activeBranchId: state.activeBranchId,
        auth: state.auth,
        preferences: state.preferences,
        db: state.db,
      }),
      onRehydrateStorage: () => (state, error) => {
        if (error || !state) {
          useMockStorageIssue.setState({ issue: "read" });
          return;
        }
        useMockStorageIssue.setState({ issue: null });
        state.setHydrated(true);
      },
    }
  )
);

export function retryMockStorage() {
  return useMockStorageIssue.getState().issue === "read"
    ? useMockStore.persist.rehydrate()
    : useMockStore.getState().setHydrated(true);
}

export function guardMockAccess(options?: { requireAuth?: boolean; ownerOnly?: boolean; allowOffline?: boolean }) {
  assertMockMode();
  const state = useMockStore.getState();
  if (!options?.allowOffline && state.offlineSimulated) {
    throw new ApiError("Simulated offline mode is active. Reconnect or disable Offline Simulation to retry.", 503);
  }
  if ((options?.requireAuth ?? true) && !state.auth.signedIn) {
    throw new ApiError("Demo seller session is signed out. Sign in with Demo Mode to access workspace data.", 401);
  }
  if (options?.ownerOnly && state.auth.role !== "OWNER") {
    throw new ApiError("Permission denied (403): Your SELLER_STAFF demo role cannot modify owner-restricted settings.", 403);
  }
  return state;
}
