import { createUploadTask, FileSystemUploadType } from "expo-file-system/legacy";
import { validateTarget, type Transfer } from "./uploadContract";

export const transfer: Transfer = async (signed, file, signal, onProgress) => {
  validateTarget(signed);
  if (signal.aborted) throw new Error("Upload cancelled.");
  const task = createUploadTask(signed.url, file.uri, {
    httpMethod: signed.method,
    headers: signed.headers,
    uploadType: FileSystemUploadType.BINARY_CONTENT,
  }, (event) => {
    if (event.totalBytesExpectedToSend > 0) onProgress(event.totalBytesSent / event.totalBytesExpectedToSend);
  });
  const cancel = () => { void task.cancelAsync().catch(() => {}); };
  signal.addEventListener("abort", cancel, { once: true });
  try {
    const result = await task.uploadAsync();
    if (signal.aborted || !result || result.status < 200 || result.status >= 300) {
      throw new Error("Storage did not confirm upload.");
    }
  } finally {
    signal.removeEventListener("abort", cancel);
  }
};
