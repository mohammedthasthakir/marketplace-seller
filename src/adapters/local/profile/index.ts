import { onboardingBusinessSchema } from "../onboarding";
import { guardMockAccess } from "../store";

export const profileSchema = onboardingBusinessSchema.pick({ displayName: true, businessEmail: true, businessPhone: true, websiteUrl: true });
export const localProfileAdapter = {
  update(input: Parameters<typeof profileSchema.parse>[0]) {
    const state = guardMockAccess({ ownerOnly: true });
    const data = profileSchema.parse(input);
    state.mutateDb((db) => ({ ...db, profile: { ...db.profile, ...data } }));
  },
};
