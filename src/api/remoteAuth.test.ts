import { beforeEach, expect, it, jest } from "@jest/globals";

const mockRequest = jest.fn();
jest.mock("axios", () => ({
  __esModule: true,
  default: {
    create: () => ({ request: (...args: unknown[]) => mockRequest(...args) }),
    isAxiosError: () => false,
  },
}));
jest.mock("../config/app-config", () => ({ APP_CONFIG: { enableRemoteApi: true } }));
jest.mock("../adapters/tokenVault", () => ({
  tokenVault: { read: async () => null, write: async () => {}, clear: async () => {} },
}));

import { api, requestSellerOtp, selectSeller, startSellerOtpOutcome, useAccess, verifySellerOtp } from "../auth";

const id = "44c511a5-557b-4be1-86af-05a2cbbe43a0";

beforeEach(async () => {
  mockRequest.mockReset();
  await api.clear();
  useAccess.setState({ customer: false, sellerId: undefined });
});

it("routes the DASHBOARD seller OTP outcome to the seller workspace", async () => {
  mockRequest.mockImplementation(async ({ url, method, data, headers }) => {
    if (url.endsWith("/auth/seller/otp/request")) {
      expect(method).toBe("POST");
      expect(data).toEqual({ phone: "9876543210" });
      return { data: { message: "OTP sent", challengeId: id, expiresInSeconds: 300 } };
    }
    if (url.endsWith("/auth/seller/otp/verify")) {
      expect(data).toEqual({ phone: "9876543210", challengeId: id, otp: "123456", deviceName: "Seller app" });
      return { data: {
        nextStep: "DASHBOARD",
        accessToken: "test-access",
        refreshToken: "test-refresh",
        user: { id, sellerId: id, appContext: "SELLER", roles: ["SELLER"] },
      } };
    }
    expect(headers.Authorization).toBe("Bearer test-access");
    return { data: {} };
  });
  await requestSellerOtp("9876543210");
  const outcome = await verifySellerOtp("9876543210", id, "123456");
  await startSellerOtpOutcome(outcome);
  expect(useAccess.getState().sellerId).toBe(id);
  expect(useAccess.getState().customer).toBe(false);
});

it("routes ONBOARDING OTP outcome to a customer session", async () => {
  mockRequest.mockResolvedValue({ data: {
    nextStep: "ONBOARDING",
    application: null,
    accessToken: "onboarding-access",
    refreshToken: "onboarding-refresh",
    user: { id, roles: ["CUSTOMER"] },
  } });
  const outcome = await verifySellerOtp("9876543210", id, "123456");
  await startSellerOtpOutcome(outcome);
  expect(useAccess.getState()).toMatchObject({ customer: true, sellerId: undefined });
  await expect(api.get("/seller-applications/me/steps", "customer")).resolves.toBeDefined();
});

it("keeps SELECT_SELLER in a customer session and replaces it after seller selection", async () => {
  mockRequest.mockImplementation(async ({ url, headers, data }) => {
    if (url.endsWith("/auth/seller/otp/verify")) return { data: {
      nextStep: "SELECT_SELLER",
      sellers: [{ id, businessName: "Partlane Motors" }],
      application: null,
      accessToken: "choice-access",
      refreshToken: "choice-refresh",
      user: { id, roles: ["SELLER", "SELLER_STAFF"] },
    } };
    if (url.endsWith("/auth/seller/select")) {
      expect(headers.Authorization).toBe("Bearer choice-access");
      expect(data).toEqual({ sellerId: id });
      return { data: {
        nextStep: "DASHBOARD",
        accessToken: "seller-access",
        refreshToken: "seller-refresh",
        user: { id, sellerId: id, appContext: "SELLER", roles: ["SELLER_STAFF"] },
      } };
    }
    return { data: {} };
  });
  const outcome = await verifySellerOtp("9876543210", id, "123456");
  await startSellerOtpOutcome(outcome);
  expect(outcome.nextStep).toBe("SELECT_SELLER");
  if (outcome.nextStep !== "SELECT_SELLER") throw new Error("Expected seller selection.");
  await selectSeller(outcome.sellers[0].id);
  expect(useAccess.getState()).toMatchObject({ customer: false, sellerId: id });
});

it("rejects invalid phone and OTP values before sending", async () => {
  await expect(requestSellerOtp("+919876543210")).rejects.toBeTruthy();
  await expect(verifySellerOtp("9876543210", "not-a-uuid", "12345")).rejects.toBeTruthy();
  expect(mockRequest).not.toHaveBeenCalled();
});
