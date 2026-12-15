import { useLocalSearchParams } from "expo-router";
import { RouteWorkspace } from "../../../src/screens/operations/RouteWorkspace";
export default function Settlement() {
  const { settlementId } = useLocalSearchParams();
  return <RouteWorkspace key={String(settlementId)} area="settlements" id={String(settlementId)} />;
}
