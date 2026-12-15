import { Redirect, useLocalSearchParams } from "expo-router";
import { links, route, type WorkspaceArea } from "../../src/features/workspace/navigation";
export default function Development() {
  const { area } = useLocalSearchParams<{ area: WorkspaceArea }>();
  return <Redirect href={area === "more" || links.some(([value]) => value === area) ? route(area) : "/dashboard"} />;
}
