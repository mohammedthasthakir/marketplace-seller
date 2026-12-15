import { QueryClient } from "@tanstack/react-query";
import { create } from "zustand";
import { z } from "zod";
import { ApiError, createApi, decode, tokenPair } from "./api/client";

export const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } });
export const useAccess = create<{ customer: boolean; sellerId?: string; sessionEpoch: number }>(() => ({ customer: false, sessionEpoch: 0 }));
export const api = createApi(() => {
  useAccess.setState({ customer: false, sellerId: undefined });
  queryClient.clear();
}, { onSessionChange: () => {
  useAccess.setState((state) => ({ customer: false, sellerId: undefined, sessionEpoch: state.sessionEpoch + 1 }));
  queryClient.clear();
} });
export const phoneSchema = z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number.");
export const codeSchema = z.string().regex(/^\d{6}$/, "Enter the six-digit code.");
const otpChallenge = z.object({ challengeId: z.uuid(), expiresInSeconds: z.number().int().positive() });
const contextFields = { userId: z.uuid(), sessionId: z.uuid(), roles: z.array(z.string()) };
const customerMe = z.object({ user: z.object({ ...contextFields, appContext: z.literal("CUSTOMER"), sellerId: z.never().optional() }) });
const sellerMe = z.object({ user: z.object({ ...contextFields, appContext: z.literal("SELLER"), sellerId: z.uuid(),
  roles: z.array(z.string()).refine((roles) => roles.includes("SELLER") || roles.includes("SELLER_STAFF")),
}) });
export const parseSellerIdentity = (raw: unknown) => decode(raw, sellerMe).user;

export async function requestOtp(phone: string) {
  const body = { phone: phoneSchema.parse(phone) };
  return decode(await api.post("/auth/otp/request", body), otpChallenge);
}

export async function verifyOtp(phone: string, challengeId: string, otp: string) {
  const body = { phone: phoneSchema.parse(phone), challengeId: z.uuid().parse(challengeId), otp: codeSchema.parse(otp), deviceName: "Seller app" };
  const tokens = decode(await api.post("/auth/otp/verify", body), tokenPair);
  await api.start({ ...tokens, scope: "customer" });
  try {
    decode(await api.get("/auth/me", "customer"), customerMe);
    useAccess.setState({ customer: true, sellerId: undefined });
  } catch (error) {
    await api.clear();
    throw error;
  }
}

const sellerOtpChallenge = z.object({
  message: z.string().optional(),
  challengeId: z.uuid(),
  expiresInSeconds: z.number().int().positive(),
});
const sellerApplication = z.object({
  status: z.string(),
  submittedAt: z.string().nullable().optional(),
}).nullable();
const sellerDashboardOutcome = z.object({
  nextStep: z.literal("DASHBOARD"),
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  tokenType: z.string().optional(),
  expiresIn: z.number().optional(),
  user: z.object({ id: z.uuid(), sellerId: z.uuid(), appContext: z.literal("SELLER"), roles: z.array(z.string()) }),
});
const sellerOnboardingOutcome = z.object({
  nextStep: z.literal("ONBOARDING"),
  application: sellerApplication,
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  tokenType: z.string().optional(),
  expiresIn: z.number().optional(),
  user: z.object({ id: z.uuid(), roles: z.array(z.string()) }),
});
const sellerSelectionOutcome = z.object({
  nextStep: z.literal("SELECT_SELLER"),
  sellers: z.array(z.object({ id: z.uuid(), businessName: z.string().min(1) })),
  application: sellerApplication,
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  tokenType: z.string().optional(),
  expiresIn: z.number().optional(),
  user: z.object({ id: z.uuid(), roles: z.array(z.string()) }),
});
const sellerOtpOutcome = z.union([sellerDashboardOutcome, sellerOnboardingOutcome, sellerSelectionOutcome]);

export type SellerOtpChallenge = z.infer<typeof sellerOtpChallenge>;
export type SellerOtpOutcome = z.infer<typeof sellerOtpOutcome>;
export type SellerSelection = z.infer<typeof sellerSelectionOutcome>;

export async function requestSellerOtp(phone: string) {
  const body = { phone: phoneSchema.parse(phone) };
  return decode(await api.post("/auth/seller/otp/request", body), sellerOtpChallenge);
}

export async function verifySellerOtp(phone: string, challengeId: string, otp: string, deviceName = "Seller app") {
  const body = {
    phone: phoneSchema.parse(phone),
    challengeId: z.uuid().parse(challengeId),
    otp: codeSchema.parse(otp),
    deviceName: z.string().trim().min(1).max(255).parse(deviceName),
  };
  return decode(await api.post("/auth/seller/otp/verify", body), sellerOtpOutcome);
}

export async function startSellerOtpOutcome(outcome: SellerOtpOutcome) {
  if (outcome.nextStep === "DASHBOARD") {
    await api.start({ accessToken: outcome.accessToken, refreshToken: outcome.refreshToken, scope: "seller" });
    useAccess.setState({ customer: false, sellerId: outcome.user.sellerId });
    queryClient.clear();
    return outcome;
  }
  await api.start({ accessToken: outcome.accessToken, refreshToken: outcome.refreshToken, scope: "customer" });
  useAccess.setState({ customer: true, sellerId: undefined });
  queryClient.clear();
  return outcome;
}

export async function selectSeller(sellerId: string) {
  const result = decode(await api.write("/auth/seller/select", "POST", "customer", { sellerId: z.uuid().parse(sellerId) }), sellerDashboardOutcome);
  await api.start({ accessToken: result.accessToken, refreshToken: result.refreshToken, scope: "seller" });
  useAccess.setState({ customer: false, sellerId: result.user.sellerId });
  queryClient.clear();
  return result;
}

let restoring: Promise<void> | undefined;
export function restoreCustomer() {
  return restoring ??= (async () => {
    try {
      if (useAccess.getState().customer || useAccess.getState().sellerId) return;
      const scope = await api.restore();
      if (scope === "customer") {
        decode(await api.get("/auth/me", scope), customerMe);
        useAccess.setState({ customer: true, sellerId: undefined });
      } else if (scope === "seller") {
        const user = parseSellerIdentity(await api.get("/auth/me", scope));
        useAccess.setState({ customer: false, sellerId: user.sellerId });
      }
    } catch (error) {
      await api.clear();
      throw error;
    } finally { restoring = undefined; }
  })();
}

export async function signOut() {
  useAccess.setState({ customer: false, sellerId: undefined });
  queryClient.clear();
  await api.logout();
}

// Do not activate seller access based on the account type selected in the UI.
export async function verifySellerIdentity(tokens: z.infer<typeof tokenPair>) {
  if (useAccess.getState().customer) throw new ApiError("Sign out of the applicant session first.");
  let user: ReturnType<typeof parseSellerIdentity>;
  try {
    user = parseSellerIdentity(await api.inspectSeller(tokens.accessToken));
  } catch (error) {
    await api.post("/auth/logout", { refreshToken: tokens.refreshToken }).catch(() => {});
    throw error;
  }
  queryClient.clear();
  await api.start({ ...tokens, scope: "seller" });
  useAccess.setState({ customer: false, sellerId: user.sellerId });
}
