import { z } from "zod";
import { ApiError } from "../../../api/client";
import { guardMockAccess, useMockStore } from "../store";

export const onboardingBusinessSchema = z.object({
  businessName: z.string().trim().min(2, "Business name is required.").max(180),
  displayName: z.string().trim().min(2, "Display name is required.").max(180),
  legalBusinessName: z.string().trim().min(2, "Legal business name is required.").max(200),
  legalType: z.enum(["INDIVIDUAL", "SOLE_PROPRIETORSHIP", "PARTNERSHIP", "LIMITED_LIABILITY_PARTNERSHIP", "PRIVATE_LIMITED", "PUBLIC_LIMITED", "OTHER"]),
  businessEmail: z.email("Enter a valid business email."),
  businessPhone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number."),
  websiteUrl: z.union([z.literal(""), z.url("Enter a full https:// URL.")]),
});

export const onboardingGstSchema = z.object({
  gstDeclaration: z.enum(["REGISTERED", "EXEMPT", "NOT_REGISTERED"]),
  gstin: z.string().trim().toUpperCase(),
}).refine((v) => v.gstDeclaration !== "REGISTERED" || /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v.gstin), {
  path: ["gstin"],
  message: "Enter a valid 15-character GSTIN (e.g. 33AABFK9821C1Z2).",
});

export const onboardingAddressSchema = z.object({
  addressLine1: z.string().trim().min(5, "Street address is required.").max(255),
  locality: z.string().trim().min(2, "Locality is required.").max(120),
  city: z.string().trim().min(2, "City is required.").max(120),
  state: z.string().trim().min(2, "State is required.").max(120),
  postalCode: z.string().trim().regex(/^\d{6}$/, "Enter a 6-digit Indian PIN code."),
});

export const onboardingBankSchema = z.object({
  beneficiaryReference: z.string().trim().min(4, "Enter a provider beneficiary reference.").max(100),
  accountHolderName: z.string().trim().min(2, "Enter the account holder name.").max(180),
  maskedAccountNumber: z.string().trim().regex(/^[Xx*•]{2,}\d{2,4}$/, "Use a masked account number such as XXXXXX7720 (never enter full digits)."),
  bankIfsc: z.string().trim().toUpperCase().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Enter a valid 11-character IFSC (e.g. HDFC0000240)."),
});

export const localOnboardingAdapter = {
  getState() {
    const state = guardMockAccess({ requireAuth: false });
    return { draft: state.db.onboarding, businessLines: state.db.businessLines };
  },
  saveBusinessDetails(input: z.infer<typeof onboardingBusinessSchema>) {
    const state = guardMockAccess({ requireAuth: false });
    const parsed = onboardingBusinessSchema.parse(input);
    state.mutateDb((db) => ({ ...db, onboarding: { ...db.onboarding, ...parsed } }));
  },
  saveBusinessLines(codes: string[]) {
    const state = guardMockAccess({ requireAuth: false });
    if (!codes.length) throw new ApiError("Select at least one business line.", 400);
    state.mutateDb((db) => ({ ...db, onboarding: { ...db.onboarding, businessLineCodes: [...new Set(codes)] } }));
  },
  saveGst(input: z.infer<typeof onboardingGstSchema>) {
    const state = guardMockAccess({ requireAuth: false });
    const parsed = onboardingGstSchema.parse(input);
    state.mutateDb((db) => ({ ...db, onboarding: { ...db.onboarding, ...parsed } }));
  },
  saveAddress(input: z.infer<typeof onboardingAddressSchema>) {
    const state = guardMockAccess({ requireAuth: false });
    const parsed = onboardingAddressSchema.parse(input);
    state.mutateDb((db) => ({ ...db, onboarding: { ...db.onboarding, ...parsed } }));
  },
  saveBank(input: z.infer<typeof onboardingBankSchema>) {
    const state = guardMockAccess({ requireAuth: false });
    const parsed = onboardingBankSchema.parse(input);
    state.mutateDb((db) => ({ ...db, onboarding: { ...db.onboarding, ...parsed } }));
  },
  simulateKycUpload(requirementId: string, fileName: string) {
    const state = guardMockAccess({ requireAuth: false });
    state.mutateDb((db) => ({
      ...db,
      onboarding: {
        ...db.onboarding,
        kycDocuments: db.onboarding.kycDocuments.map((doc) =>
          doc.requirementId === requirementId
            ? { ...doc, status: "SIMULATED_UPLOADED", fileName, uploadedAt: new Date().toISOString() }
            : doc
        ),
      },
    }));
  },
  markAgreementViewed() {
    const state = guardMockAccess({ requireAuth: false });
    state.mutateDb((db) => ({ ...db, onboarding: { ...db.onboarding, agreementViewed: true } }));
  },
  acceptAgreement() {
    const state = guardMockAccess({ requireAuth: false });
    if (!state.db.onboarding.agreementViewed) throw new ApiError("Preview the seller agreement before accepting.", 400);
    state.mutateDb((db) => ({
      ...db,
      onboarding: { ...db.onboarding, agreementAccepted: true, agreementAcceptedAt: new Date().toISOString() },
    }));
  },
  getBlockers(): string[] {
    const { onboarding } = useMockStore.getState().db;
    const blockers: string[] = [];
    if (!onboarding.businessName.trim()) blockers.push("Complete business details.");
    if (!onboarding.businessLineCodes.length) blockers.push("Select at least one business line.");
    if (onboarding.gstDeclaration === "REGISTERED" && !onboarding.gstin) blockers.push("Provide GSTIN for registered seller.");
    if (!onboarding.addressLine1.trim() || !onboarding.postalCode.trim()) blockers.push("Complete business address.");
    if (!onboarding.beneficiaryReference.trim()) blockers.push("Provide masked payout details.");
    const missingDocs = onboarding.kycDocuments.filter((d) => d.required && d.status === "MISSING");
    if (missingDocs.length) blockers.push(`Upload required KYC documents (${missingDocs.map((d) => d.name).join(", ")}).`);
    if (!onboarding.agreementAccepted) blockers.push("Accept the Partlane Seller Agreement.");
    return blockers;
  },
  submitApplication() {
    const state = guardMockAccess({ requireAuth: false });
    const blockers = this.getBlockers();
    if (blockers.length > 0) throw new ApiError(blockers[0], 400);
    state.mutateDb((db) => ({
      ...db,
      onboarding: { ...db.onboarding, status: "SUBMITTED_UNDER_DEMO_REVIEW", submittedAt: new Date().toISOString() },
    }));
  },
  setSimulatedStatus(status: "DRAFT" | "SUBMITTED_UNDER_DEMO_REVIEW" | "SIMULATED_APPROVED" | "SIMULATED_REJECTED") {
    const state = guardMockAccess({ requireAuth: false });
    state.mutateDb((db) => ({ ...db, onboarding: { ...db.onboarding, status } }));
  },
};
