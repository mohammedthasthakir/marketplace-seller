import * as DocumentPicker from "expo-document-picker";

export const supportedTypes = ["application/pdf", "image/jpeg", "image/png"] as const;
export type UploadFile = { name: string; mimeType: string; size: number; uri: string; file?: File };

export function validateFile(file: UploadFile, maxBytes: number) {
  if (!supportedTypes.some((type) => type === file.mimeType)) throw new Error("Choose a PDF, JPEG, or PNG.");
  if (!Number.isSafeInteger(file.size) || file.size < 1 || file.size > maxBytes) throw new Error("The document is empty or exceeds the upload size limit.");
}

export async function pickDocument(maxBytes: number): Promise<UploadFile | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: [...supportedTypes], copyToCacheDirectory: true });
  if (result.canceled) return null;
  const asset = result.assets[0];
  const picked = { name: asset.name, mimeType: asset.mimeType ?? "", size: asset.size ?? -1, uri: asset.uri, file: asset.file };
  validateFile(picked, maxBytes);
  return picked;
}
