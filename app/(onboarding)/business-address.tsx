import { MockOnboarding } from "../../src/features/onboarding/Onboarding";
import { DemoOnly } from "../../src/screens/DemoOnly";
export default function BusinessAddress() { return <DemoOnly redirect="/business-details"><MockOnboarding step="/business-address" /></DemoOnly>; }
