import { useLocalSearchParams } from "expo-router";
import { RouteWorkspace } from "../../../src/screens/operations/RouteWorkspace";
export default function Order() {
  const { orderId } = useLocalSearchParams();
  return <RouteWorkspace key={String(orderId)} area="orders" id={String(orderId)} />;
}
