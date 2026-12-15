import { APP_CONFIG } from "../src/config/app-config";
import { PhoneVerification } from "../src/features/auth/Auth";
import { SellerLoginScreen } from "../src/screens/Entry";

export default function Apply() {
  return APP_CONFIG.dataMode === "MOCK" ? <PhoneVerification /> : <SellerLoginScreen />;
}
