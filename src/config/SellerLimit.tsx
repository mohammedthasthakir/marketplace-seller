import { Text } from "react-native";
import { useEffectiveConfiguration } from "./ConfigurationProvider";
import { Copy } from "../components/ui/demo";
import type { SellerConfiguration } from "./sellerConfiguration";

type LimitKey = keyof SellerConfiguration["limits"];

export function SellerLimit({ limit, label }: { limit: LimitKey; label: string }) {
  const { seller } = useEffectiveConfiguration();
  const value = seller.configuration?.limits[limit];
  if (seller.error) return <Text accessibilityRole="alert">Seller limits are unavailable. The server will validate this action.</Text>;
  if (seller.loading && !seller.configuration) return <Copy>Loading seller limits…</Copy>;
  return <Copy>{value === undefined
    ? `${label}: not available for this account. The server will validate this action.`
    : `${label}: ${value}. This is a global limit, not permission to perform an action.`}</Copy>;
}
