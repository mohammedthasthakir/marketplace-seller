import { MockOnboarding } from "../../src/features/onboarding/Onboarding";
import { DemoOnly } from "../../src/screens/DemoOnly";
export default function BankDetails() { return <DemoOnly redirect="/status"><MockOnboarding step="/bank-details" /></DemoOnly>; }
