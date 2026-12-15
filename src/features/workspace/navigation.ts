import type { Href } from "expo-router";

export const groups = [
  { title: "WORKSPACE", items: [["dashboard", "Dashboard"], ["catalogue", "Catalogue"], ["offers", "Offers"], ["branches", "Branches"], ["inventory", "Inventory"]] },
  { title: "FULFILMENT", items: [["orders", "Orders"], ["shipments", "Shipments"], ["returns", "Returns"]] },
  { title: "FINANCE", items: [["earnings", "Earnings"], ["settlements", "Settlements"], ["payouts", "Payout profiles"], ["tax", "Tax registrations"]] },
  { title: "ACCOUNT", items: [["team", "Team"], ["support", "Support"], ["notifications", "Notifications"], ["reviews", "Reviews"], ["profile", "Seller profile"], ["security", "Security"], ["settings", "Settings"]] },
] as const;
export type WorkspaceArea = typeof groups[number]["items"][number][0] | "more";
export const links = groups.flatMap((group) => [...group.items]);
export const route = (area: WorkspaceArea) => `/${area}` as Href;
const pathParams: Partial<Record<WorkspaceArea, string>> = { orders: "orderId", branches: "branchId", offers: "offerId", settlements: "settlementId", support: "conversationId" };
export const detail = (area: WorkspaceArea, id: string): Href => (pathParams[area]
  ? { pathname: `/${area}/[${pathParams[area]}]`, params: { [pathParams[area]!]: id } }
  : { pathname: "/record/[area]/[id]", params: { area, id } }) as Href;
export const create = (area: WorkspaceArea): Href => area === "offers" ? "/offers/create" : { pathname: "/record/[area]/[id]", params: { area, id: "new" } };
