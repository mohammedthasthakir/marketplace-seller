import { useLocalSearchParams } from "expo-router";
import { RouteWorkspace } from "../../../src/screens/operations/RouteWorkspace";
export default function Branch() {
  const { branchId } = useLocalSearchParams();
  return <RouteWorkspace key={String(branchId)} area="branches" id={String(branchId)} />;
}
