import { router } from "expo-router";
import { APP_CONFIG } from "../../config/app-config";
import { MockWorkspace } from "../../features/workspace/Workspace";
import type { WorkspaceArea } from "../../features/workspace/navigation";
import { Action, Notice, Shell } from "../Entry";
import type { Area, DetailArea } from "./modules";
import { Workspace } from "./Workspace";

function isDetailArea(area: Area): area is DetailArea {
  return area === "orders" || area === "branches" || area === "offers" || area === "settlements" || area === "support";
}

export function RouteWorkspace({ area, id }: { area: WorkspaceArea; id?: string }) {
  if (APP_CONFIG.dataMode === "MOCK") return <MockWorkspace area={area} id={id} />;
  if (area === "shipments") return <Shell title="Shipments" intro="Manage shipments from their seller orders.">
    <Notice text="Open an order to view or request its shipments." />
    <Action label="Open orders" onPress={() => router.replace("/orders")} />
  </Shell>;
  const detail = id && id !== "new" && isDetailArea(area) ? area : undefined;
  return <Workspace area={area} record={id} detail={detail} create={area === "offers" && id === "new"} />;
}
