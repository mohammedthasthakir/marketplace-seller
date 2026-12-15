import { beforeEach, expect, it, jest } from "@jest/globals";

const mockRequest = jest.fn();
jest.mock("axios", () => ({
  __esModule: true,
  default: { create: () => ({ request: (...args: unknown[]) => mockRequest(...args) }), isAxiosError: () => false },
}));
jest.mock("../config/app-config", () => ({ APP_CONFIG: { enableRemoteApi: true } }));
jest.mock("../adapters/tokenVault", () => ({
  tokenVault: { read: async () => null, write: async () => {}, clear: async () => {} },
}));

import { api } from "../auth";
import { formPayload, getOnboardingSteps, onboardingFormPayload, saveOnboardingForm, type FormStep } from "./onboardingSteps";

const common = { title: "Details", complete: false, accessible: true, blockers: [], actions: [] };
const owner: FormStep = {
  ...common, id: "owner", fields: [
    { name: "fullName", label: "Full name", type: "text", required: true,
      validation: [{ field: "fullName", name: "isLength", each: false, constraints: [2, 201] }] },
    { name: "phone", label: "Verified phone", type: "tel", required: true, readOnly: true, validation: [] },
  ], values: { fullName: null, phone: "+919876543210", phoneVerified: true },
  actions: [{ method: "PUT", path: "/api/v1/seller-applications/me/owner" }],
};
const branch: FormStep = {
  ...common, id: "primary-branch", fields: [
    { name: "latitude", label: "Latitude", type: "number", required: true, validation: [
      { field: "latitude", name: "isNumber", each: false, constraints: [{ maxDecimalPlaces: 7 }] },
      { field: "latitude", name: "min", each: false, constraints: [-90] },
      { field: "latitude", name: "max", each: false, constraints: [90] },
    ] },
  ], values: { id: "existing", latitude: 0 }, actions: [{ method: "PUT", path: "/api/v1/seller-applications/me/primary-branch" }],
};

beforeEach(async () => {
  mockRequest.mockReset();
  await api.clear();
  await api.start({ scope: "customer", accessToken: "onboarding-access", refreshToken: "test-refresh" });
});

it("loads backend-driven six-step data with the onboarding bearer token before application creation", async () => {
  mockRequest.mockResolvedValue({ data: {
    application: null, editable: true, canSubmit: false, currentStep: "business", steps: [
      { ...common, id: "business", fields: [], values: null },
      { ...owner, accessible: false }, { ...branch, accessible: false },
      { ...common, id: "kyc", accessible: false, correctionsAllowed: false, documents: [], upload: {
        allowedContentTypes: ["application/pdf"], maximumFileSizeBytes: 1000, expiryDateFormat: "YYYY-MM-DD", uploadUrlValidation: [], completeValidation: [],
      } },
      { ...common, id: "agreement", accessible: false, agreement: null },
      { ...common, id: "submit", accessible: false },
    ],
  } });
  const result = await getOnboardingSteps(new AbortController().signal);
  expect(result.application).toBeNull();
  expect(result.steps.map((step) => step.id)).toEqual(["business", "owner", "primary-branch", "kyc", "agreement", "submit"]);
  expect(result.steps[1]).toMatchObject({ values: { phone: "+919876543210", phoneVerified: true } });
  expect(result.steps[2]).toMatchObject({ values: { latitude: 0 } });
  expect(mockRequest).toHaveBeenCalledWith(expect.objectContaining({
    url: expect.stringMatching(/\/seller-applications\/me\/steps$/), method: "GET", headers: { Authorization: "Bearer onboarding-access" },
  }));
});

it("validates backend number rules and excludes read-only fields from saves", () => {
  expect(formPayload(owner.fields, { fullName: "  Seller Owner  ", phone: "+919876543210" })).toEqual({ fullName: "Seller Owner" });
  expect(formPayload(branch.fields, { latitude: "-12.1234567" })).toEqual({ latitude: -12.1234567 });
  expect(() => formPayload(branch.fields, { latitude: "" })).toThrow("required");
  expect(() => formPayload(branch.fields, { latitude: "91" })).toThrow("90");
  expect(() => formPayload(branch.fields, { latitude: "12.12345678" })).toThrow("decimal places");
  const phone = [{ name: "phone", label: "Phone", type: "tel" as const, required: true,
    validation: [{ field: "phone", name: "matches", each: false, constraints: [{ pattern: "^[6-9]\\d{9}$", flags: "" }] }] }];
  expect(formPayload(phone, { phone: "9876543210" })).toEqual({ phone: "9876543210" });
  expect(() => formPayload(phone, { phone: "1234567890" })).toThrow("valid Indian mobile number");
});

it("never sends Google coordinates or a Google place ID with manual coordinates", () => {
  const locationStep: FormStep = { ...branch, fields: [
    { name: "coordinateSource", label: "Source", type: "select", required: false, options: ["MANUAL", "DEVICE", "GOOGLE"], validation: [] },
    { name: "googlePlaceId", label: "Place", type: "text", required: false, requiredWhen: { field: "coordinateSource", equals: "GOOGLE" }, validation: [] },
    { ...branch.fields[0], required: false, requiredUnless: { field: "coordinateSource", equals: "GOOGLE" } },
    { ...branch.fields[0], name: "longitude", label: "Longitude", required: false, requiredUnless: { field: "coordinateSource", equals: "GOOGLE" } },
  ] };
  const values = { coordinateSource: "MANUAL", googlePlaceId: "old-place", latitude: "12", longitude: "13" };
  expect(onboardingFormPayload(locationStep, values, "selected-place")).toEqual({ coordinateSource: "GOOGLE", googlePlaceId: "selected-place" });
  expect(onboardingFormPayload(locationStep, { ...values, coordinateSource: "GOOGLE" })).toEqual({ coordinateSource: "GOOGLE", googlePlaceId: "old-place" });
  expect(onboardingFormPayload(locationStep, values)).toEqual({ coordinateSource: "MANUAL", latitude: 12, longitude: 13 });
  expect(() => onboardingFormPayload(locationStep, { ...values, longitude: "" })).toThrow("required");
});

it("preserves conditional and visibility metadata returned by the backend", async () => {
  const conditional = [
    { name: "method", label: "Method", type: "select" as const, required: true, options: ["A", "B"], validation: [] },
    { name: "reference", label: "Reference", type: "text" as const, required: false, requiredWhen: { field: "method", equals: "A" }, validation: [] },
    { name: "amount", label: "Amount", type: "number" as const, required: false, requiredUnless: { field: "method", equals: "A" }, validation: [] },
    { name: "hidden", label: "Hidden", type: "text" as const, required: true, visible: false, validation: [] },
  ];
  mockRequest.mockResolvedValue({ data: {
    application: null, editable: true, canSubmit: false, currentStep: "business",
    steps: [{ ...common, id: "business", fields: conditional, values: null }],
  } });
  const result = await getOnboardingSteps(new AbortController().signal);
  const step = result.steps[0];
  if (step.id !== "business") throw new Error("Expected business step");
  expect(step.fields).toEqual(conditional);
  expect(() => formPayload(step.fields, { method: "A" })).toThrow("Reference is required");
  expect(() => formPayload(step.fields, { method: "B" })).toThrow("Amount is required");
  expect(formPayload(step.fields, { method: "A", reference: "ref", hidden: "ignored" })).toEqual({ method: "A", reference: "ref" });
  expect(formPayload(step.fields, { method: "B", amount: "3" })).toEqual({ method: "B", amount: 3 });
});

it("uses the returned authenticated owner and branch actions, and rejects unrelated paths", async () => {
  mockRequest.mockResolvedValue({ data: {} });
  await saveOnboardingForm(owner, { fullName: "Seller Owner" });
  await saveOnboardingForm(branch, { latitude: 12.5 });
  expect(mockRequest).toHaveBeenNthCalledWith(1, expect.objectContaining({ method: "PUT", url: expect.stringMatching(/\/seller-applications\/me\/owner$/), data: { fullName: "Seller Owner" }, headers: { Authorization: "Bearer onboarding-access" } }));
  expect(mockRequest).toHaveBeenNthCalledWith(2, expect.objectContaining({ method: "PUT", url: expect.stringMatching(/\/seller-applications\/me\/primary-branch$/), data: { latitude: 12.5 } }));
  expect(() => saveOnboardingForm({ ...owner, actions: [{ method: "PUT", path: "/api/v1/auth/logout" }] }, {})).toThrow("valid onboarding save action");
});
