import { MfaVerification } from "../../src/features/auth/Auth";
import { DemoOnly } from "../../src/screens/DemoOnly";

export default function MfaVerificationRoute() {
  return <DemoOnly redirect="/sign-in"><MfaVerification /></DemoOnly>;
}
