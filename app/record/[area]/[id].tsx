import { RecordRoute } from "../../../src/features/workspace/Workspace";
import { DemoOnly } from "../../../src/screens/DemoOnly";

export default function DemoRecordRoute() {
  return <DemoOnly redirect="/more"><RecordRoute /></DemoOnly>;
}
