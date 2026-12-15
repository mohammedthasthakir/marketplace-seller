import type { UploadFile } from "./filePicker";

export type SignedUpload = {
  url: string;
  method: "PUT" | "POST" | "PATCH";
  headers: Record<string, string>;
  storageKey: string;
};
export type Transfer = (signed: SignedUpload, file: UploadFile, signal: AbortSignal, onProgress: (value: number) => void) => Promise<void>;

export function validateTarget(signed: SignedUpload) {
  const url = new URL(signed.url);
  if (url.protocol !== "https:" || url.username || url.password || !["PUT", "POST", "PATCH"].includes(signed.method) ||
    !signed.storageKey || Object.keys(signed.headers).some((name) => /^(authorization|proxy-authorization|cookie)$/i.test(name))) {
    throw new Error("The API supplied an unsupported storage target.");
  }
}

export async function uploadThenComplete(
  signed: SignedUpload, file: UploadFile, signal: AbortSignal, transfer: Transfer,
  complete: (body: { storageKey: string; originalName: string }, signal: AbortSignal) => Promise<unknown>,
  onProgress: (value: number) => void,
) {
  validateTarget(signed);
  if (signal.aborted) throw new Error("Upload cancelled.");
  await transfer(signed, file, signal, onProgress);
  if (signal.aborted) throw new Error("Upload cancelled before completion. Refresh the checklist before retrying.");
  await complete({ storageKey: signed.storageKey, originalName: file.name }, signal);
}
