import { AppState, Platform } from "react-native";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";
import { APP_CONFIG } from "./app-config";
import {
  effectiveConfiguration,
  resolveConfigurationContext,
  type ConfigurationContext,
  type EffectiveConfiguration,
} from "./effective";
import { useSellerConfiguration } from "./sellerConfiguration";

type ConfigurationState = {
  configuration: EffectiveConfiguration | null;
  stale: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  seller: ReturnType<typeof useSellerConfiguration>;
};

const ConfigurationContextValue = createContext<ConfigurationState | null>(null);

const refreshIntervalMs = 5 * 60 * 1_000;

function runtimePlatform(): ConfigurationContext["platform"] {
  if (Platform.OS === "android") return "ANDROID";
  if (Platform.OS === "ios") return "IOS";
  return "WEB";
}

export function ConfigurationProvider({ children }: PropsWithChildren) {
  const seller = useSellerConfiguration(runtimePlatform());
  const contextState = useMemo(() => {
    try {
      return { context: resolveConfigurationContext(runtimePlatform()), error: null };
    } catch (error) {
      return {
        context: null,
        error: error instanceof Error ? error.message : "Invalid public configuration context.",
      };
    }
  }, []);
  const [configuration, setConfiguration] = useState<EffectiveConfiguration | null>(null);
  const [stale, setStale] = useState(false);
  const [error, setError] = useState<string | null>(contextState.error);

  const refresh = useCallback(async () => {
    if (!APP_CONFIG.enableRemoteApi) return;
    if (!contextState.context) {
      setError(contextState.error ?? "Invalid public configuration context.");
      return;
    }
    try {
      const snapshot = await effectiveConfiguration.refresh(contextState.context);
      setConfiguration(snapshot.configuration);
      setStale(false);
      setError(null);
    } catch (cause) {
      const cached = effectiveConfiguration.getCached(contextState.context);
      if (cached) setConfiguration(cached.configuration);
      setStale(Boolean(cached));
      setError(cause instanceof Error ? cause.message : "Server configuration is unavailable.");
    }
  }, [contextState]);

  useEffect(() => {
    if (!APP_CONFIG.enableRemoteApi) return;
    void refresh();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    const timer = setInterval(() => void refresh(), refreshIntervalMs);
    return () => {
      subscription.remove();
      clearInterval(timer);
    };
  }, [refresh]);

  const value = useMemo(() => ({ configuration, stale, error, refresh, seller }), [configuration, stale, error, refresh, seller]);
  return <ConfigurationContextValue.Provider value={value}>{children}</ConfigurationContextValue.Provider>;
}

export function useEffectiveConfiguration() {
  const value = useContext(ConfigurationContextValue);
  if (!value) throw new Error("ConfigurationProvider is required.");
  return value;
}
