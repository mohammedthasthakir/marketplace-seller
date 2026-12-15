import { ApiError } from "../../../api/client";
import { DEMO_META, makeMockId } from "../../../mocks/factories";
import { onboardingBankSchema } from "../onboarding";
import { guardMockAccess } from "../store";

export const payoutSchema = onboardingBankSchema;
export const localPayoutsAdapter = {
  create(input: Parameters<typeof payoutSchema.parse>[0]) {
    const state = guardMockAccess({ ownerOnly: true });
    const data = payoutSchema.parse(input);
    if (state.db.payoutProfiles.some((row) => row.beneficiaryReference === data.beneficiaryReference)) throw new ApiError("That demo beneficiary reference already exists.", 409);
    const row = { ...DEMO_META, ...data, id: makeMockId("pay"), providerCode: "DEMO", isActive: true, isDefault: !state.db.payoutProfiles.some((profile) => profile.isDefault), simulatedVerification: "PENDING_DEMO_CHECK" as const, createdAt: new Date().toISOString() };
    state.mutateDb((db) => ({ ...db, payoutProfiles: [row, ...db.payoutProfiles] }));
  },
  update(id: string, action: "default" | "deactivate") {
    const state = guardMockAccess({ ownerOnly: true });
    const row = state.db.payoutProfiles.find((entry) => entry.id === id && entry.isActive);
    if (!row) throw new ApiError("Active payout profile not found.", 404);
    const fallback = state.db.payoutProfiles.find((entry) => entry.id !== id && entry.isActive);
    state.mutateDb((db) => ({ ...db, payoutProfiles: db.payoutProfiles.map((entry) => action === "default"
      ? { ...entry, isDefault: entry.id === id }
      : entry.id === id ? { ...entry, isActive: false, isDefault: false } : row.isDefault && entry.id === fallback?.id ? { ...entry, isDefault: true } : entry) }));
  },
};
