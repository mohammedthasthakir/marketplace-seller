import { useLocalSearchParams } from "expo-router";
import { RouteWorkspace } from "../../../src/screens/operations/RouteWorkspace";
export default function Offer() {
  const { offerId } = useLocalSearchParams();
  return <RouteWorkspace key={String(offerId)} area="offers" id={String(offerId)} />;
}
