import { router, useLocalSearchParams } from "expo-router";
import { Action, Notice, Shell } from "./Entry";

const modules = {
  dashboard: "Dashboard",
  orders: "Orders",
  catalogue: "Catalogue",
  inventory: "Inventory",
  more: "More",
  branches: "Branches",
  offers: "Offers",
  settlements: "Settlements",
  returns: "Returns",
  earnings: "Earnings",
  payouts: "Payout accounts",
  tax: "Tax registrations",
  team: "Team",
  support: "Support",
  notifications: "Notifications",
  profile: "Profile",
  security: "Security",
  settings: "Settings",
  reviews: "Reviews",
} as const;
type Module = keyof typeof modules;
const detailModules = new Set<Module>(["orders", "branches", "offers", "settlements", "support"]);

export default function WorkspaceAccess() {
  const { workspace } = useLocalSearchParams<{ workspace?: string | string[] }>();
  const [section, record, extra] = Array.isArray(workspace) ? workspace : (workspace ?? "").split("/");
  const exists = Object.prototype.hasOwnProperty.call(modules, section);
  const module = section as Module;
  const validDetail = !record || (detailModules.has(module) && /^[a-zA-Z0-9_-]{1,180}$/.test(record));
  const valid = exists && validDetail && !extra;
  return <Shell title={valid ? modules[module] : "Page not found"} intro={valid ? "Partlane seller workspace" : "This link does not point to a supported module or record."}>
    {valid ? <Notice error text="Seller access is unavailable. The deployed authentication contract must identify an approved seller membership before this screen can request operational data. Applicant sessions do not qualify." /> : null}
    <Action label="Seller sign-in" onPress={() => router.replace("/sign-in")} />
    <Action label="Return to welcome" secondary onPress={() => router.replace("/")} />
  </Shell>;
}
