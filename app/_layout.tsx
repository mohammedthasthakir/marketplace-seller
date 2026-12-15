import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_800ExtraBold } from "@expo-google-fonts/inter/800ExtraBold";
import { QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Platform } from "react-native";
import { SafeAreaProvider, initialWindowMetrics } from "react-native-safe-area-context";
import { queryClient } from "../src/auth";
import { ConfigurationProvider } from "../src/config/ConfigurationProvider";

export default function Layout() {
  useFonts({ Inter_400Regular, Inter_600SemiBold, Inter_800ExtraBold });
  return (
    <SafeAreaProvider initialMetrics={Platform.OS === "web" ? undefined : initialWindowMetrics}>
      <QueryClientProvider client={queryClient}>
        <ConfigurationProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, animation: "none", gestureEnabled: Platform.OS === "ios" }} />
        </ConfigurationProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
