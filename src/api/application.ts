import { z } from "zod";
import { api } from "../auth";
import { ApiError, decode } from "./client";

const applicationPath = "/seller-applications/me";
export const legalType = z.enum(["INDIVIDUAL", "SOLE_PROPRIETORSHIP", "PARTNERSHIP", "LIMITED_LIABILITY_PARTNERSHIP", "PRIVATE_LIMITED", "PUBLIC_LIMITED", "OTHER"]);
export const gstDeclaration = z.enum(["NOT_DECLARED", "UNREGISTERED", "REGISTERED"]);
const text = z.string().trim().min(2).max(200);
const lineCode = z.string().trim().min(2).max(60);
const phone = z.string().regex(/^[6-9]\d{9}$/);
export const createApplicationDto = z.object({
  businessName: text,
  legalType,
  gstDeclaration: gstDeclaration.optional(),
  displayName: text.optional(),
  legalBusinessName: z.string().trim().min(2).max(250).optional(),
  businessEmail: z.email().min(5).max(255).optional(),
  businessPhone: phone.optional(),
  websiteUrl: z.httpUrl().min(8).max(1000).optional(),
  businessLineCodes: z.array(lineCode).max(20).refine((codes) => new Set(codes).size === codes.length).optional(),
});
export const applicationSchema = z.object({
  status: z.enum(["APPLIED", "UNDER_REVIEW", "APPROVED", "REJECTED", "SUSPENDED", "CLOSED"]),
  id: z.uuid(),
  submittedAt: z.iso.datetime().nullable(),
  businessName: z.string().nullish(),
  businessLines: z.array(z.object({ status: z.string(), businessLine: z.object({ code: lineCode }) })),
  legalType: legalType.nullish(),
  gstDeclaration: gstDeclaration.nullish(),
  displayName: z.string().nullish(),
  legalBusinessName: z.string().nullish(),
  businessEmail: z.string().nullish(),
  businessPhone: z.string().nullish(),
  websiteUrl: z.string().nullish(),
});

export const agreementLink = z.object({
  documentUrl: z.url().nullable(),
  title: z.string().nullish(),
  version: z.union([z.string(), z.number()]).nullish(),
  accepted: z.boolean(),
  id: z.uuid(),
});

export const isDraft = (value?: Pick<z.infer<typeof applicationSchema>, "status" | "submittedAt">) =>
  value?.status === "APPLIED" && value.submittedAt === null;

export const checklistSchema = z.object({
  canSubmit: z.boolean(),
  blockers: z.array(z.unknown()),
  agreement: agreementLink.nullable(),
  requirementsConfigured: z.boolean(),
  documents: z.array(z.object({
    requirementId: z.uuid(),
    documentType: z.object({ code: z.string(), name: z.string() }),
    required: z.boolean(),
    requiresExpiryDate: z.boolean(),
    satisfied: z.boolean(),
    document: z.object({ id: z.uuid(), originalName: z.string().nullable(), status: z.string(),
      expired: z.boolean(), reviewNote: z.string().nullable(), expiresAt: z.iso.datetime().nullable(),
    }).nullable(),
  })),
});

export const getApplication = async (signal: AbortSignal) =>
  decode(await api.get(applicationPath, "customer", signal), applicationSchema);
export const getChecklist = async (signal: AbortSignal) =>
  decode(await api.get(`${applicationPath}/kyc/checklist`, "customer", signal), checklistSchema);
export const businessLinesSchema = z.array(z.object({ code: z.string().min(1), name: z.string().min(1), description: z.string().nullish() }));
export const getBusinessLines = async (signal: AbortSignal) =>
  decode(await api.getPublic("/catalogue/business-lines", signal), businessLinesSchema);
export const saveBusinessLines = (codes: string[]) =>
  api.write(applicationPath, "PATCH", "customer", { businessLineCodes: z.array(lineCode).max(20).parse([...new Set(codes)]) });

export const createApplication = (draft: z.input<typeof createApplicationDto>) =>
  api.write("/seller-applications", "POST", "customer", createApplicationDto.parse(draft));

const businessPatch = createApplicationDto.omit({ gstDeclaration: true, businessLineCodes: true });
export const saveBusinessDetails = (draft: z.input<typeof businessPatch>) =>
  api.write(applicationPath, "PATCH", "customer", businessPatch.parse(draft));
export const saveGst = (value: z.input<typeof gstDeclaration>) =>
  api.write(applicationPath, "PATCH", "customer", { gstDeclaration: gstDeclaration.parse(value) });
export const acceptAgreement = () => api.write(`${applicationPath}/agreement/accept`, "POST", "customer");

export function canSubmitApplication(application: Parameters<typeof isDraft>[0], checklist: unknown) {
  const parsed = checklistSchema.safeParse(checklist);
  return isDraft(application) && parsed.success && parsed.data.canSubmit &&
    parsed.data.requirementsConfigured && parsed.data.documents.some((item) => item.required) &&
    parsed.data.documents.every((item) => !item.required || item.satisfied) &&
    parsed.data.blockers.length === 0 && parsed.data.agreement?.accepted === true &&
    parsed.data.agreement.documentUrl?.startsWith("https://") === true;
}

export async function submitApplication() {
  // Recheck on the server before sending this consequential transition.
  const [application, checklist] = await Promise.all([
    api.get(applicationPath, "customer").then((raw) => decode(raw, applicationSchema)),
    api.get(`${applicationPath}/kyc/checklist`, "customer").then((raw) => decode(raw, checklistSchema)),
  ]);
  if (!canSubmitApplication(application, checklist)) {
    throw new ApiError("The server checklist no longer permits submission. Review the latest status and blockers.");
  }
  return api.write(`${applicationPath}/submit`, "POST", "customer");
}

const signedKyc = z.object({ uploadUrl: z.url(), method: z.literal("PUT"), requiredHeaders: z.record(z.string(), z.string()),
  storageKey: z.string().min(1), maximumFileSizeBytes: z.number().int().positive(),
});

export async function prepareKycUpload(documentTypeCode: string, file: { name: string; mimeType: string }, signal: AbortSignal) {
  return decode(await api.write(`${applicationPath}/kyc/upload-url`, "POST", "customer", {
    documentTypeCode: z.string().regex(/^[A-Z][A-Z0-9_]{1,99}$/).parse(documentTypeCode),
    originalName: z.string().min(1).max(255).parse(file.name),
    contentType: z.enum(["application/pdf", "image/jpeg", "image/png"]).parse(file.mimeType),
  }, signal, { showValidation: true }), signedKyc);
}
export const completeKycUpload = (body: { storageKey: string; originalName: string; expiresAt?: string }, signal: AbortSignal) =>
  api.write(`${applicationPath}/kyc/complete`, "POST", "customer", body, signal, { showValidation: true });
export const getKycDownload = async (id: string) => decode(
  await api.get(`${applicationPath}/kyc/documents/${z.uuid().parse(id)}/download-url`, "customer"),
  z.object({ downloadUrl: z.url() }),
);
