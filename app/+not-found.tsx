import { Link } from "expo-router";
import { Shell } from "../src/screens/Entry";

export default function UnknownRoute() {
  return <Shell title="Page not found" intro="This link does not point to a supported Partlane screen.">
    <Link href="/more">Open the workspace directory</Link>
    <Link href="/">Return to welcome</Link>
  </Shell>;
}
