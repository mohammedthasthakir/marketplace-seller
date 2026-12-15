import { RecoveryCodes } from "../../src/features/auth/Auth";
import { DemoOnly } from "../../src/screens/DemoOnly";

export default function RecoveryCodesRoute() {
  return <DemoOnly redirect="/security"><RecoveryCodes /></DemoOnly>;
}
