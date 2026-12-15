import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { completeKycUpload, getKycDownload, prepareKycUpload } from "../api/application";
import { requireOnboardingAction, type KycStep } from "../api/onboardingSteps";
import { pickDocument } from "../adapters/filePicker";
import { transfer } from "../adapters/presignedUpload";
import { uploadThenComplete } from "../adapters/uploadContract";
import { openDocument } from "../adapters/externalViewer";
import { Actions, Button, Copy, Input, Panel, Status } from "../components/ui/demo";
import { Toast } from "../components/ui/Toast";
import { Notice } from "./Entry";

type Item = KycStep["documents"][number];

export function KycDocuments({ step, editable, refreshing, refresh }: {
  step: KycStep; editable: boolean; refreshing: boolean; refresh: () => Promise<void>;
}) {
  const controller = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState<string>();
  const [dates, setDates] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dateErrors, setDateErrors] = useState<Record<string, string>>({});
  const [progress, setProgress] = useState<number>();
  const [notice, setNotice] = useState<{ text: string; error: boolean }>();
  useEffect(() => () => controller.current?.abort(), []);

  async function upload(item: Item) {
    if (controller.current) return;
    setErrors((old) => ({ ...old, [item.requirementId]: "" }));
    const expiresAt = dates[item.requirementId]?.trim();
    if (item.requiresExpiryDate && !z.iso.date().safeParse(expiresAt).success) {
      setDateErrors((old) => ({ ...old, [item.requirementId]: "Enter a valid expiry date in YYYY-MM-DD format." }));
      return;
    }
    const task = new AbortController();
    controller.current = task;
    setBusy(item.requirementId);
    setNotice(undefined);
    setProgress(undefined);
    try {
      requireOnboardingAction(step.actions, { method: "POST", path: "/seller-applications/me/kyc/upload-url" });
      requireOnboardingAction(step.actions, { method: "POST", path: "/seller-applications/me/kyc/complete" });
      const file = await pickDocument(step.upload.maximumFileSizeBytes);
      if (!file || task.signal.aborted) return;
      if (!step.upload.allowedContentTypes.includes(file.mimeType)) throw new Error("This file type is not accepted for KYC.");
      const signed = await prepareKycUpload(item.documentType.code, file, task.signal);
      if (file.size > signed.maximumFileSizeBytes) throw new Error("The document exceeds the upload size limit.");
      await uploadThenComplete({ url: signed.uploadUrl, method: signed.method, headers: signed.requiredHeaders, storageKey: signed.storageKey },
        file, task.signal, transfer, (body, signal) => completeKycUpload({ ...body, ...(item.requiresExpiryDate ? { expiresAt } : {}) }, signal), setProgress);
      setNotice({ text: `${item.documentType.name} uploaded. It will be reviewed with your application.`, error: false });
    } catch (error) {
      if (!task.signal.aborted) setErrors((old) => ({ ...old, [item.requirementId]: error instanceof Error ? error.message : "Upload failed. Please try again." }));
    } finally {
      try { await refresh(); } catch (error) { setNotice({ text: error instanceof Error ? error.message : "Could not refresh application steps.", error: true }); }
      controller.current = null;
      setBusy(undefined);
    }
  }

  return <>
    {step.documents.length ? <Copy>Upload the required documents to continue. Uploaded documents will be reviewed with your application.</Copy> : null}
    {!step.documents.length ? <Notice text="No KYC document requirements were returned." /> : null}
    {step.documents.map((item) => {
      const canUpload = step.accessible && (editable || step.correctionsAllowed && item.document?.status === "REJECTED");
      return <Panel key={item.requirementId} title={item.documentType.name} caption={item.required ? "Required" : "Optional"}
        action={<Status value={item.document?.expired ? "EXPIRED" : item.document?.status ?? "MISSING"} />}>
        {item.document?.originalName ? <Copy>{item.document.originalName}</Copy> : null}
        {!item.document ? <Copy>{item.required ? "Please upload this document to continue." : "Upload this document if applicable."}</Copy>
          : item.document.expired ? <Notice error text={canUpload ? "This document has expired. Please replace it." : "This document has expired. Contact support for help."} />
          : item.document.status === "REJECTED" ? <Notice error text={canUpload ? "This document was rejected. Please replace it." : "This document was rejected. Contact support for help."} /> : null}
        {item.document?.reviewNote ? <Copy>Review note: {item.document.reviewNote}</Copy> : null}
        {item.document?.expiresAt ? <Copy>Expires {item.document.expiresAt.slice(0, 10)}</Copy> : null}
        {canUpload && item.requiresExpiryDate ? <Input label={`${item.documentType.name} expiry date (YYYY-MM-DD)`}
          value={dates[item.requirementId] ?? ""} editable={!busy && !refreshing} placeholder="YYYY-MM-DD"
          error={dateErrors[item.requirementId]}
          onChangeText={(value) => { setDates((old) => ({ ...old, [item.requirementId]: value })); setDateErrors((old) => ({ ...old, [item.requirementId]: "" })); }} /> : null}
        {errors[item.requirementId] ? <Notice error text={errors[item.requirementId]} /> : null}
        <Actions>{item.document ? <Button label={`Open ${item.documentType.name}`} disabled={Boolean(busy)} onPress={() => {
          const id = item.document?.id;
          if (id) void getKycDownload(id).then(({ downloadUrl }) => openDocument(downloadUrl))
            .catch(() => setNotice({ text: "Could not open this document. Refresh and try again.", error: true }));
        }} /> : null}
          {canUpload ? <Button primary={!item.document || item.document.expired || item.document.status === "REJECTED"} label={busy === item.requirementId ? "Uploading…" : `${item.document ? "Replace" : "Upload"} ${item.documentType.name}`}
            disabled={Boolean(busy) || refreshing} onPress={() => void upload(item)} /> : null}</Actions>
      </Panel>;
    })}
    {busy ? <><Notice text={progress === undefined ? "Waiting for file selection or storage authorization." : `File transfer: ${Math.round(progress * 100)}%`} />
      <Button label="Cancel upload" onPress={() => controller.current?.abort()} /></> : null}
    {notice ? notice.error ? <Notice text={notice.text} error /> : <Toast message={notice.text} onDismiss={() => setNotice(undefined)} /> : null}
  </>;
}
