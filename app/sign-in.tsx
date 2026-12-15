import { APP_CONFIG } from "../src/config/app-config";
import { Login } from "../src/features/auth/Auth";
import { SellerLoginScreen } from "../src/screens/Entry";

export default function SignIn() {
  return APP_CONFIG.dataMode === "MOCK" ? <Login /> : <SellerLoginScreen />;
}
