import { OtpVerification } from "../../src/features/auth/Auth";
import { DemoOnly } from "../../src/screens/DemoOnly";

export default function OtpRoute() {
  return <DemoOnly redirect="/apply"><OtpVerification /></DemoOnly>;
}
