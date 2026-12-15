import { useLocalSearchParams } from "expo-router";
import { RouteWorkspace } from "../../../src/screens/operations/RouteWorkspace";
export default function Conversation() {
  const { conversationId } = useLocalSearchParams();
  return <RouteWorkspace key={String(conversationId)} area="support" id={String(conversationId)} />;
}
