import { router } from "expo-router";
import { Action, Notice, Shell } from "./Entry";
import { APP_CONFIG } from "../config/app-config";
import { AccountChallenge } from "../features/auth/Auth";

export type OwnerFlow = "activation" | "password/reset";

export function OwnerAccess({ flow }: { flow: OwnerFlow }) {
  return APP_CONFIG.dataMode === "MOCK" ? <AccountChallenge activation={flow === "activation"} /> : <RemoteOwnerAccess flow={flow} />;
}
function RemoteOwnerAccess({ flow }: { flow: OwnerFlow }) {
  const activation = flow === "activation";
  return <Shell title="Seller sign-in uses SMS" intro="Seller activation and password-based access are retired. Continue with the verified seller mobile number and SMS OTP.">
    <Notice text={activation
      ? "Approved sellers do not need a separate activation step. Sign in with SMS OTP."
      : "Password reset is not available for seller sign-in. Sign in with SMS OTP."} />
    <Action label="Continue to seller sign-in" onPress={() => router.replace("/sign-in")} />
  </Shell>;
}
