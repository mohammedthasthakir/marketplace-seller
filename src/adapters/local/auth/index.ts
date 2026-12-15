import { z } from "zod";
import { ApiError } from "../../../api/client";
import { DEMO_META, makeMockId, type SellerRole } from "../../../mocks/factories";
import { getTransientRecoveryCodes, guardMockAccess, setTransientRecoveryCodes, useMockStore } from "../store";

export const demoPhoneSchema = z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number.");
export const demoOtpSchema = z.string().trim().regex(/^\d{6}$/, "Enter the six-digit demo code shown on screen.");
export const demoLoginSchema = z.object({
  identifier: z.string().trim().min(3, "Enter a demo email or 10-digit mobile number."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  requireMfaStep: z.boolean().optional(),
});
export const demoPasswordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current demo password."),
  newPassword: z.string().min(12, "New password must be at least 12 characters.").max(128),
  confirmPassword: z.string().min(12, "Confirm your new password."),
}).refine((v) => v.newPassword === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match." });

function issueRecoveryCodes(): string[] {
  const codes = Array.from({ length: 6 }, (_, i) => `DEMO-${makeMockId("rec").slice(-5).toUpperCase()}-${i + 1}`);
  setTransientRecoveryCodes(codes);
  return codes;
}
let phoneChallenge: { phone: string; expiresAt: number } | undefined;
let mfaChallenge: { role: SellerRole; expiresAt: number } | undefined;
let accountChallengeExpiresAt = 0;
let recoveryPage: string[] = [];
const expiresSoon = () => Date.now() + 120_000;
function requireCode(code: string, expected = "123456") {
  if (demoOtpSchema.parse(code) !== expected) throw new ApiError("Incorrect demo code.", 400);
}

export const localAuthAdapter = {
  async signInQuickDemo(role: SellerRole = "OWNER") {
    guardMockAccess({ requireAuth: false });
    mfaChallenge = undefined;
    useMockStore.getState().mutateAuth({ signedIn: true, role });
    return { signedIn: true, role };
  },
  async requestPhoneOtp(phone: string) {
    guardMockAccess({ requireAuth: false });
    const parsed = demoPhoneSchema.parse(phone);
    phoneChallenge = { phone: parsed, expiresAt: expiresSoon() };
    useMockStore.getState().mutateAuth({ applicantVerified: false });
    return { challengeId: makeMockId("otp"), phone: parsed, demoHintCode: "123456", expiresInSeconds: 120 };
  },
  async verifyPhoneOtp(phone: string, otp: string) {
    guardMockAccess({ requireAuth: false });
    if (phoneChallenge?.phone !== demoPhoneSchema.parse(phone) || phoneChallenge.expiresAt < Date.now()) throw new ApiError("Request a new demo OTP.", 400);
    requireCode(otp);
    phoneChallenge = undefined;
    useMockStore.getState().mutateAuth({ applicantVerified: true });
    return { verified: true };
  },
  async loginWithCredentials(input: z.infer<typeof demoLoginSchema>) {
    guardMockAccess({ requireAuth: false });
    const data = demoLoginSchema.parse(input);
    const role: SellerRole = data.identifier.toLowerCase().includes("staff") ? "SELLER_STAFF" : "OWNER";
    if (data.requireMfaStep) {
      mfaChallenge = { role, expiresAt: expiresSoon() };
      useMockStore.getState().mutateAuth({ signedIn: false });
      return { outcome: "MFA_REQUIRED" as const, challengeId: makeMockId("mfa") };
    }
    mfaChallenge = undefined;
    useMockStore.getState().mutateAuth({ signedIn: true, role });
    return { outcome: "AUTHENTICATED" as const, role };
  },
  async verifyMfaCode(code: string) {
    guardMockAccess({ requireAuth: false });
    if (!mfaChallenge || mfaChallenge.expiresAt < Date.now()) throw new ApiError("Start demo sign-in again to request a new MFA challenge.", 400);
    const recovery = code.trim().toUpperCase();
    const codes = getTransientRecoveryCodes();
    if (codes.includes(recovery)) setTransientRecoveryCodes(codes.filter((value) => value !== recovery));
    else requireCode(code);
    useMockStore.getState().mutateAuth({ signedIn: true, role: mfaChallenge.role });
    mfaChallenge = undefined;
    return { verified: true };
  },
  async enrollTotp(code: string) {
    guardMockAccess();
    requireCode(code);
    useMockStore.getState().mutateAuth({ mfaStatus: "ENABLED", signedIn: true });
    recoveryPage = issueRecoveryCodes();
    return { enabled: true, recoveryCodes: [...recoveryPage] };
  },
  async rotateRecoveryCodes(code: string) {
    guardMockAccess();
    requireCode(code);
    recoveryPage = issueRecoveryCodes();
    return { recoveryCodes: [...recoveryPage] };
  },
  async disableMfa(code: string) {
    guardMockAccess();
    requireCode(code);
    recoveryPage = [];
    setTransientRecoveryCodes([]);
    useMockStore.getState().mutateAuth({ mfaStatus: "DISABLED" });
    return { disabled: true };
  },
  getRecoveryCodesOnce() {
    return getTransientRecoveryCodes().length ? [...recoveryPage] : [];
  },
  dismissRecoveryCodes() {
    recoveryPage = [];
  },
  async requestAccountChallenge(email: string) {
    guardMockAccess({ requireAuth: false });
    z.email("Enter a valid email address.").parse(email.trim());
    accountChallengeExpiresAt = expiresSoon();
    return { challengeId: makeMockId("chg"), demoCode: "654321" };
  },
  async confirmAccountChallenge(code: string, newPassword: string) {
    guardMockAccess({ requireAuth: false });
    if (accountChallengeExpiresAt < Date.now()) throw new ApiError("Request a new demo challenge.", 400);
    requireCode(code, "654321");
    z.string().min(12, "Password must be at least 12 characters.").parse(newPassword);
    accountChallengeExpiresAt = 0;
    useMockStore.getState().mutateAuth({ passwordChangedAt: new Date().toISOString() });
    return { confirmed: true };
  },
  async changePassword(input: z.infer<typeof demoPasswordChangeSchema>) {
    guardMockAccess();
    demoPasswordChangeSchema.parse(input);
    useMockStore.getState().mutateAuth({ passwordChangedAt: new Date().toISOString() });
    return { changed: true };
  },
  async listSessions() {
    const state = guardMockAccess();
    return state.db.sessions;
  },
  async revokeSession(sessionId: string) {
    const state = guardMockAccess();
    const target = state.db.sessions.find((s) => s.id === sessionId);
    if (!target) throw new ApiError("Session not found.", 404);
    if (target.isCurrent) throw new ApiError("Use Sign out to end the current session.", 400);
    state.mutateDb((db) => ({ ...db, sessions: db.sessions.filter((s) => s.id !== sessionId) }));
    return { revoked: true };
  },
  async addSimulatedDeviceSession() {
    const state = guardMockAccess();
    state.mutateDb((db) => ({
      ...db,
      sessions: [
        ...db.sessions,
        {
          ...DEMO_META,
          id: makeMockId("ses"),
          deviceName: "Simulated Tablet Picker",
          platform: "ANDROID",
          locationLabel: "Coimbatore Hub (Simulated)",
          isCurrent: false,
          lastUsedAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
        },
      ],
    }));
  },
  async logout() {
    mfaChallenge = undefined;
    phoneChallenge = undefined;
    accountChallengeExpiresAt = 0;
    recoveryPage = [];
    setTransientRecoveryCodes([]);
    useMockStore.getState().mutateAuth({ signedIn: false });
  },
};
