import { beforeEach, expect, it, jest } from "@jest/globals";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { View as MockView } from "react-native";
import * as onboardingApi from "../api/onboardingSteps";
import * as applicationApi from "../api/application";
import * as picker from "../adapters/filePicker";
import * as viewer from "../adapters/externalViewer";
import * as upload from "../adapters/presignedUpload";
import { ApiError } from "../api/client";
import { useAccess } from "../auth";
import { Onboarding } from "./Onboarding";

jest.mock("lucide-react-native", () => {
  const Icon = () => null;
  return { AlertCircle: Icon, Check: Icon, ChevronDown: Icon, ChevronRight: Icon, X: Icon };
});
jest.mock("expo-router", () => ({
  router: { replace: jest.fn(), push: jest.fn() },
  Link: ({ children }: { children: ReactNode }) => children,
}));
jest.mock("../components/ui/EntryLayout", () => ({
  EntryLayout: ({ children, toast }: { children: ReactNode; toast?: ReactNode }) => <MockView>{children}{toast}</MockView>,
}));
jest.mock("../config/app-config", () => ({ APP_CONFIG: { dataMode: "REMOTE", enableRemoteApi: true } }));
jest.mock("../auth", () => ({
  ...jest.requireActual<typeof import("../auth")>("../auth"),
  restoreCustomer: jest.fn(async () => {}),
}));
jest.mock("../api/onboardingSteps", () => ({
  ...jest.requireActual<typeof import("../api/onboardingSteps")>("../api/onboardingSteps"),
  getOnboardingSteps: jest.fn(), saveOnboardingForm: jest.fn(),
}));
jest.mock("../api/application", () => ({
  ...jest.requireActual<typeof import("../api/application")>("../api/application"),
  prepareKycUpload: jest.fn(), completeKycUpload: jest.fn(),
}));
jest.mock("../adapters/filePicker", () => ({ pickDocument: jest.fn() }));
jest.mock("../adapters/presignedUpload", () => ({ transfer: jest.fn() }));
jest.mock("../adapters/externalViewer", () => ({ openDocument: jest.fn() }));

const id = "44c511a5-557b-4be1-86af-05a2cbbe43a0";
const common = { complete: true, accessible: true, actions: [], blockers: [] };
const data: onboardingApi.OnboardingSteps = {
  application: { id, status: "APPLIED", submittedAt: null, businessName: "Example Motors", businessLines: [] },
  editable: true, currentStep: "submit", canSubmit: true,
  steps: [
    { ...common, id: "business", title: "Business details", fields: [
      { name: "businessName", label: "Business name", type: "text", required: true, validation: [] },
      { name: "displayName", label: "Display name", type: "text", required: false, validation: [] },
    ], values: { businessName: "Example Motors", displayName: null } },
    { ...common, id: "kyc", title: "KYC documents", correctionsAllowed: false,
      documents: [{ requirementId: id, documentType: { code: "PAN", name: "PAN document" }, required: true, requiresExpiryDate: false, satisfied: true,
        document: { id, originalName: "pan.pdf", status: "UPLOADED", expired: false, reviewNote: null, expiresAt: null } }],
      upload: { allowedContentTypes: ["application/pdf"], maximumFileSizeBytes: 1000, expiryDateFormat: "YYYY-MM-DD", uploadUrlValidation: [], completeValidation: [] } },
    { ...common, id: "agreement", title: "Seller agreement", agreement: { id, title: "Seller terms", version: 2, accepted: true, documentUrl: "https://example.test/terms" } },
    { ...common, complete: false, id: "submit", title: "Review and submit" },
  ],
};

beforeEach(() => {
  jest.clearAllMocks();
  useAccess.setState({ customer: true, sellerId: undefined });
});

async function open(dataToShow: onboardingApi.OnboardingSteps) {
  jest.mocked(onboardingApi.getOnboardingSteps).mockResolvedValue(dataToShow);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  await render(<QueryClientProvider client={client}><Onboarding step="/status" /></QueryClientProvider>);
}

it("reviews saved details and allows returning to an available section", async () => {
  await open(data);
  expect(await screen.findByText("Example Motors")).toBeTruthy();
  expect(screen.getByText("Not provided")).toBeTruthy();
  expect(screen.getByText("pan.pdf")).toBeTruthy();
  expect(screen.getByText("Uploaded")).toBeTruthy();
  expect(screen.getByText("Seller terms · Version 2")).toBeTruthy();
  expect(screen.getByText("Accepted")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Submit application" })).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "Edit business details" }));
  expect(screen.getByLabelText("Business name *")).toBeTruthy();
});

it("shows a clear submitted status and read-only details without draft blockers", async () => {
  await open({ ...data, application: { ...data.application!, status: "UNDER_REVIEW", submittedAt: "2026-12-14T10:00:00.000Z" },
    editable: false, currentStep: null, canSubmit: false,
    steps: data.steps.map((step) => ({ ...step, accessible: false, blockers: ["This application is not an editable draft"] })) as onboardingApi.OnboardingSteps["steps"] });
  expect(await screen.findByText("Application under review")).toBeTruthy();
  expect(screen.getByText("Submitted on 2026-12-14")).toBeTruthy();
  expect(screen.getByText("Example Motors")).toBeTruthy();
  expect(screen.queryByText("This application is not an editable draft")).toBeNull();
  expect(screen.queryByRole("button", { name: "Submit application" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Edit business details" })).toBeNull();
});

it("creates business details before an application exists and follows the refreshed current step", async () => {
  const business: onboardingApi.FormStep = { ...common, complete: false, id: "business", title: "Business details",
    fields: [{ name: "businessName", label: "Business name", type: "text", required: true, validation: [] }],
    values: null, actions: [{ method: "POST", path: "/api/v1/seller-applications" }] };
  const owner: onboardingApi.FormStep = { ...common, complete: false, id: "owner", title: "Owner details",
    fields: [{ name: "fullName", label: "Full name", type: "text", required: true, validation: [] }],
    values: { fullName: null }, actions: [{ method: "PUT", path: "/api/v1/seller-applications/me/owner" }] };
  const initial: onboardingApi.OnboardingSteps = { ...data, application: null, currentStep: "business", canSubmit: false,
    steps: [business, { ...owner, accessible: false }, ...data.steps.slice(1)] };
  await open(initial);
  await fireEvent.changeText(await screen.findByLabelText("Business name *"), "Example Motors");
  jest.mocked(onboardingApi.saveOnboardingForm).mockResolvedValue(undefined);
  jest.mocked(onboardingApi.getOnboardingSteps).mockResolvedValue({ ...initial, application: data.application, currentStep: "owner",
    steps: [{ ...business, complete: true, values: { businessName: "Example Motors" } }, owner, ...data.steps.slice(1)] });
  await fireEvent.press(screen.getByRole("button", { name: "Save and continue" }));
  expect(await screen.findByLabelText("Full name *")).toBeTruthy();
  expect(onboardingApi.saveOnboardingForm).toHaveBeenCalledWith(business, { businessName: "Example Motors" });
});

it("shows actionable document guidance and updates the uploaded document after refresh", async () => {
  const missing = { ...data.steps[1].documents[0], requirementId: "address", documentType: { code: "ADDRESS", name: "Address proof" }, satisfied: false, document: null };
  const kyc = { ...data.steps[1], complete: false, documents: [...data.steps[1].documents, missing],
    blockers: ["Address proof is missing, rejected, or expired", "Contact support about this application."],
    actions: [{ method: "POST" as const, path: "/api/v1/seller-applications/me/kyc/upload-url" }, { method: "POST" as const, path: "/api/v1/seller-applications/me/kyc/complete" }] };
  const awaiting: onboardingApi.OnboardingSteps = { ...data, currentStep: "kyc", canSubmit: false,
    steps: [data.steps[0], kyc, data.steps[2], { ...data.steps[3], blockers: ["Address proof is missing, rejected, or expired", "Current seller agreement has not been accepted"] }] };
  const uploaded = { ...missing, satisfied: true, document: { id, originalName: "address.pdf", status: "UPLOADED", expired: false, reviewNote: null, expiresAt: null } };
  const updated: onboardingApi.OnboardingSteps = { ...awaiting, steps: [awaiting.steps[0], { ...kyc, blockers: [], documents: [kyc.documents[0], uploaded] }, awaiting.steps[2], awaiting.steps[3]] };
  jest.mocked(picker.pickDocument).mockResolvedValue({ name: "address.pdf", mimeType: "application/pdf", size: 100, uri: "file:///address.pdf" });
  jest.mocked(applicationApi.prepareKycUpload).mockResolvedValue({ uploadUrl: "https://example.test/upload", method: "PUT", requiredHeaders: {}, storageKey: "test-key", maximumFileSizeBytes: 1000 });
  jest.mocked(upload.transfer).mockResolvedValue(undefined);
  jest.mocked(applicationApi.completeKycUpload).mockResolvedValue(undefined);
  await open(awaiting);
  expect(await screen.findByText("Please upload this document to continue.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Replace PAN document" })).toBeTruthy();
  expect(screen.getByText("Contact support about this application.")).toBeTruthy();
  expect(screen.queryByText("Address proof is missing, rejected, or expired")).toBeNull();
  expect(screen.queryByText("Current seller agreement has not been accepted")).toBeNull();
  await fireEvent.press(screen.getByRole("button", { name: "Submission requirements" }));
  expect(screen.getByText("Current seller agreement has not been accepted")).toBeTruthy();
  jest.mocked(onboardingApi.getOnboardingSteps).mockResolvedValue(updated);
  await fireEvent.press(screen.getByRole("button", { name: "Upload Address proof" }));
  expect(await screen.findByText("address.pdf")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Replace Address proof" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Upload Address proof" })).toBeNull();
  expect(applicationApi.completeKycUpload).toHaveBeenCalledTimes(1);
});

it("shows expiry validation on the relevant document only after trying to upload", async () => {
  const kyc = { ...data.steps[1], complete: false, documents: [{ ...data.steps[1].documents[0], requiresExpiryDate: true, document: null, satisfied: false }] };
  await open({ ...data, currentStep: "kyc", steps: [data.steps[0], kyc, data.steps[2], data.steps[3]] });
  expect(await screen.findByRole("button", { name: "Upload PAN document" })).toBeTruthy();
  expect(screen.queryByText("Enter a valid expiry date in YYYY-MM-DD format.")).toBeNull();
  await fireEvent.press(screen.getByRole("button", { name: "Upload PAN document" }));
  expect(screen.getByText("Enter a valid expiry date in YYYY-MM-DD format.")).toBeTruthy();
  expect(picker.pickDocument).not.toHaveBeenCalled();
  await fireEvent.changeText(screen.getByLabelText("PAN document expiry date (YYYY-MM-DD)"), "2028-01-01");
  expect(screen.queryByText("Enter a valid expiry date in YYYY-MM-DD format.")).toBeNull();
});

it("shows an upload failure beside the document without reporting success", async () => {
  const kyc = { ...data.steps[1], complete: false,
    documents: [{ ...data.steps[1].documents[0], document: null, satisfied: false }],
    actions: [{ method: "POST" as const, path: "/api/v1/seller-applications/me/kyc/upload-url" }, { method: "POST" as const, path: "/api/v1/seller-applications/me/kyc/complete" }] };
  jest.mocked(picker.pickDocument).mockRejectedValue(new Error("Choose a PDF, JPEG, or PNG."));
  await open({ ...data, currentStep: "kyc", steps: [data.steps[0], kyc, data.steps[2], data.steps[3]] });
  await fireEvent.press(await screen.findByRole("button", { name: "Upload PAN document" }));
  expect(await screen.findByText("Choose a PDF, JPEG, or PNG.")).toBeTruthy();
  expect(screen.queryByText("PAN document uploaded. It will be reviewed with your application.")).toBeNull();
  expect(applicationApi.completeKycUpload).not.toHaveBeenCalled();
});

it("guides agreement acceptance without duplicate prerequisite warnings", async () => {
  const agreement = { ...data.steps[2], complete: false, blockers: ["Current seller agreement has not been accepted"],
    agreement: { ...data.steps[2].agreement!, accepted: false } };
  await open({ ...data, currentStep: "agreement", steps: [data.steps[0], data.steps[1], agreement, data.steps[3]] });
  expect(await screen.findByText("Open and read the agreement, then confirm your acceptance to continue.")).toBeTruthy();
  expect(screen.queryByText("Current seller agreement has not been accepted")).toBeNull();
  expect(screen.queryByRole("button", { name: "Accept agreement" })).toBeNull();
  jest.mocked(viewer.openDocument).mockResolvedValue(undefined);
  await fireEvent.press(screen.getByRole("button", { name: "Open agreement" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Accept agreement" })).toBeTruthy());
});

it("renders owner fields, keeps the verified phone read-only, and refreshes after saving", async () => {
  const owner: onboardingApi.FormStep = { ...common, complete: false, id: "owner", title: "Owner details",
    fields: [
      { name: "fullName", label: "Full name", type: "text", required: true, validation: [] },
      { name: "email", label: "Email", type: "email", required: true, validation: [{ field: "email", name: "isEmail", each: false, constraints: [] }] },
      { name: "phone", label: "Verified mobile number", type: "tel", required: true, readOnly: true, validation: [] },
    ], values: { fullName: null, email: null, phone: "+919876543210", phoneVerified: true },
    actions: [{ method: "PUT", path: "/api/v1/seller-applications/me/owner" }], blockers: ["Owner full name is required", "Owner email is required", "A verified owner mobile number is required"] };
  await open({ ...data, currentStep: "owner", steps: [data.steps[0], owner, ...data.steps.slice(1)] });
  const phone = await screen.findByLabelText("Verified mobile number (read-only)");
  expect(phone.props.editable).toBe(false);
  expect(phone.props.value).toBe("+919876543210");
  expect(screen.queryByText("Owner full name is required")).toBeNull();
  expect(screen.queryByText("Owner email is required")).toBeNull();
  expect(screen.getByText("A verified owner mobile number is required")).toBeTruthy();
  expect(screen.queryByText("Full name is required.")).toBeNull();
  await fireEvent.press(screen.getByRole("button", { name: "Save and continue" }));
  expect(screen.getByText("Full name is required.")).toBeTruthy();
  expect(screen.getByText("Email is required.")).toBeTruthy();
  expect(onboardingApi.saveOnboardingForm).not.toHaveBeenCalled();
  await fireEvent.changeText(screen.getByLabelText("Full name *"), "Seller Owner");
  await fireEvent.changeText(screen.getByLabelText("Email *"), "owner@example.test");
  jest.mocked(onboardingApi.saveOnboardingForm).mockResolvedValue(undefined);
  await fireEvent.press(screen.getByRole("button", { name: "Save and continue" }));
  await waitFor(() => expect(onboardingApi.saveOnboardingForm).toHaveBeenCalledWith(owner, { fullName: "Seller Owner", email: "owner@example.test" }));
  await waitFor(() => expect(onboardingApi.getOnboardingSteps).toHaveBeenCalledTimes(2));
});

it("does not render fields the backend marks invisible", async () => {
  const owner: onboardingApi.FormStep = { ...common, id: "owner", title: "Owner details",
    fields: [
      { name: "fullName", label: "Full name", type: "text", required: true, validation: [] },
      { name: "internalCode", label: "Internal code", type: "text", required: true, visible: false, validation: [] },
    ], values: { fullName: "", internalCode: "internal" } };
  await open({ ...data, currentStep: "owner", steps: [data.steps[0], owner, ...data.steps.slice(1)] });
  expect(await screen.findByLabelText("Full name *")).toBeTruthy();
  expect(screen.queryByLabelText("Internal code *")).toBeNull();
});

it("saves primary branch coordinates as numbers and displays backend submission blockers", async () => {
  const branch: onboardingApi.FormStep = { ...common, complete: false, id: "primary-branch", title: "Primary shop/branch details",
    fields: [
      { name: "latitude", label: "Latitude", type: "number", required: true, validation: [{ field: "latitude", name: "min", each: false, constraints: [-90] }, { field: "latitude", name: "max", each: false, constraints: [90] }] },
      { name: "longitude", label: "Longitude", type: "number", required: true, validation: [] },
    ], values: { latitude: null, longitude: null }, actions: [{ method: "PUT", path: "/api/v1/seller-applications/me/primary-branch" }], blockers: [] };
  const submit = { ...data.steps[3], blockers: ["Owner email is required"] };
  await open({ ...data, currentStep: "primary-branch", canSubmit: false, steps: [data.steps[0], branch, data.steps[1], data.steps[2], submit] });
  await fireEvent.press(await screen.findByRole("button", { name: "Submission requirements" }));
  expect(screen.getByText("Owner email is required")).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText("Latitude *"), "91");
  await fireEvent.changeText(screen.getByLabelText("Longitude *"), "-73.1234567");
  await fireEvent.press(screen.getByRole("button", { name: "Save and continue" }));
  expect(screen.getByText("Enter a number no greater than 90.")).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText("Latitude *"), "12.5");
  jest.mocked(onboardingApi.saveOnboardingForm).mockResolvedValue(undefined);
  await fireEvent.press(screen.getByRole("button", { name: "Save and continue" }));
  await waitFor(() => expect(onboardingApi.saveOnboardingForm).toHaveBeenCalledWith(branch, { latitude: 12.5, longitude: -73.1234567 }));
});

it("preserves values and displays a save error after refreshing the steps", async () => {
  const owner: onboardingApi.FormStep = { ...common, id: "owner", title: "Owner details", fields: [
    { name: "fullName", label: "Full name", type: "text", required: true, validation: [] },
  ], values: { fullName: "Original name" }, actions: [{ method: "PUT", path: "/api/v1/seller-applications/me/owner" }] };
  await open({ ...data, currentStep: "owner", steps: [data.steps[0], owner, ...data.steps.slice(1)] });
  await fireEvent.changeText(await screen.findByLabelText("Full name *"), "Changed name");
  jest.mocked(onboardingApi.saveOnboardingForm).mockRejectedValue(new ApiError("Could not save owner details."));
  await fireEvent.press(screen.getByRole("button", { name: "Save and continue" }));
  expect(await screen.findByText("Could not save owner details.")).toBeTruthy();
  expect(screen.getByLabelText("Full name *").props.value).toBe("Changed name");
  expect(onboardingApi.getOnboardingSteps).toHaveBeenCalledTimes(2);
});

it("shows a loading failure without falling back to development data", async () => {
  jest.mocked(onboardingApi.getOnboardingSteps).mockRejectedValue(new ApiError("Cannot reach the API."));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  await render(<QueryClientProvider client={client}><Onboarding step="/status" /></QueryClientProvider>);
  expect(await screen.findByText("Cannot reach the API.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Retry application steps" })).toBeTruthy();
  expect(screen.queryByText("Example Motors")).toBeNull();
});

it("allows only rejected documents to be corrected after submission and sends the expiry date", async () => {
  const rejected = { ...data.steps[1].documents[0], requiresExpiryDate: true, satisfied: false,
    document: { ...data.steps[1].documents[0].document!, status: "REJECTED", reviewNote: "Please upload a clearer image." } };
  const approved = { ...data.steps[1].documents[0], requirementId: "other", documentType: { code: "OTHER", name: "Other proof" }, document: { ...data.steps[1].documents[0].document!, status: "APPROVED" } };
  const kyc = { ...data.steps[1], correctionsAllowed: true, documents: [rejected, approved],
    actions: [{ method: "POST" as const, path: "/api/v1/seller-applications/me/kyc/upload-url" }, { method: "POST" as const, path: "/api/v1/seller-applications/me/kyc/complete" }] };
  jest.mocked(picker.pickDocument).mockResolvedValue({ name: "corrected.pdf", mimeType: "application/pdf", size: 100, uri: "file:///corrected.pdf" });
  jest.mocked(applicationApi.prepareKycUpload).mockResolvedValue({ uploadUrl: "https://example.test/upload", method: "PUT", requiredHeaders: {}, storageKey: "test-key", maximumFileSizeBytes: 1000 });
  jest.mocked(upload.transfer).mockResolvedValue(undefined);
  jest.mocked(applicationApi.completeKycUpload).mockResolvedValue(undefined);
  await open({ ...data, application: { ...data.application!, status: "UNDER_REVIEW", submittedAt: "2026-12-14T10:00:00.000Z" },
    currentStep: null, editable: false, canSubmit: false, steps: [data.steps[0], kyc, data.steps[2], data.steps[3]] });
  expect(await screen.findByText("Review note: Please upload a clearer image.")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Replace Other proof" })).toBeNull();
  await fireEvent.changeText(screen.getByLabelText("PAN document expiry date (YYYY-MM-DD)"), "2028-01-01");
  await fireEvent.press(screen.getByRole("button", { name: "Replace PAN document" }));
  await waitFor(() => expect(applicationApi.completeKycUpload).toHaveBeenCalledWith(
    { storageKey: "test-key", originalName: "corrected.pdf", expiresAt: "2028-01-01" }, expect.any(AbortSignal)));
  await waitFor(() => expect(onboardingApi.getOnboardingSteps).toHaveBeenCalledTimes(2));
});
