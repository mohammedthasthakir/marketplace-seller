import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

export async function shareEarnings(csv: string) {
  if (!(await Sharing.isAvailableAsync())) throw new Error("File sharing is unavailable on this device. Use Copy CSV.");
  const file = new File(Paths.cache, "partlane-demo-earnings.csv");
  try {
    file.create({ overwrite: true });
    file.write(csv);
    await Sharing.shareAsync(file.uri, { mimeType: "text/csv", dialogTitle: "Share demo earnings CSV" });
  } finally {
    if (file.exists) file.delete();
  }
}
