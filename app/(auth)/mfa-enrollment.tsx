import { MfaEnrollment } from "../../src/features/auth/Auth";
import { DemoOnly } from "../../src/screens/DemoOnly";

export default function MfaEnrollmentRoute() {
  return <DemoOnly redirect="/security"><MfaEnrollment /></DemoOnly>;
}
