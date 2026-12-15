import { Redirect, type Href } from "expo-router";
import type { ReactNode } from "react";
import { APP_CONFIG } from "../config/app-config";

export function DemoOnly({ children, redirect }: { children: ReactNode; redirect: Href }) {
  return APP_CONFIG.dataMode === "MOCK" ? children : <Redirect href={redirect} />;
}
