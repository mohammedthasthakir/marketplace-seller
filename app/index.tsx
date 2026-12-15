import { APP_CONFIG } from "../src/config/app-config";
import { Welcome } from "../src/features/auth/Auth";
import { SellerLoginScreen } from "../src/screens/Entry";

export default function Index() {
  return APP_CONFIG.dataMode === "MOCK" ? <Welcome /> : <SellerLoginScreen />;
}
