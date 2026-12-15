import { validateTarget, type Transfer } from "./uploadContract";

export const transfer: Transfer = (signed, file, signal, onProgress) => {
  validateTarget(signed);
  return new Promise((resolve, reject) => {
    if (!file.file || signal.aborted) { reject(new Error("No browser file is available, or upload was cancelled.")); return; }
    const xhr = new XMLHttpRequest();
    const cancel = () => xhr.abort();
    xhr.open(signed.method, signed.url);
    xhr.timeout = 120_000;
    for (const [key, value] of Object.entries(signed.headers)) xhr.setRequestHeader(key, value);
    xhr.upload.onprogress = (event) => { if (event.lengthComputable) onProgress(event.loaded / event.total); };
    xhr.onloadend = () => signal.removeEventListener("abort", cancel);
    xhr.onload = () => xhr.status >= 200 && xhr.status < 300 && (!xhr.responseURL || new URL(xhr.responseURL).origin === new URL(signed.url).origin)
      ? resolve() : reject(new Error("Storage did not confirm upload. Refresh the checklist before retrying."));
    xhr.onabort = () => reject(new Error("Upload cancelled."));
    xhr.onerror = () => reject(new Error("Storage upload failed. Check connectivity and storage CORS."));
    xhr.ontimeout = () => reject(new Error("Storage upload timed out."));
    signal.addEventListener("abort", cancel, { once: true });
    // A typed Blob supplies an implicit Content-Type. Use bytes without adding one.
    xhr.send(file.file.slice(0, file.file.size, ""));
  });
};
