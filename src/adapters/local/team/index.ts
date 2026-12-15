import { z } from "zod";
import { ApiError } from "../../../api/client";
import { DEMO_META, makeMockId, type StaffStatus } from "../../../mocks/factories";
import { guardMockAccess } from "../store";

export const inviteStaffSchema = z.object({
  name: z.string().trim().min(2, "Enter staff member name.").max(120),
  email: z.email("Enter a valid email address."),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number."),
  roleCode: z.literal("SELLER_STAFF"),
  branchIds: z.array(z.string().min(1)).min(1, "Assign at least one branch."),
});

export const localTeamAdapter = {
  list() {
    return guardMockAccess().db.staff;
  },
  getById(memberId: string) {
    const member = guardMockAccess().db.staff.find((m) => m.id === memberId);
    if (!member) throw new ApiError("Staff member not found.", 404);
    return member;
  },
  invite(input: z.infer<typeof inviteStaffSchema>) {
    const state = guardMockAccess({ ownerOnly: true });
    const parsed = inviteStaffSchema.parse(input);
    if (state.db.staff.some((m) => m.email.toLowerCase() === parsed.email.toLowerCase() && m.status !== "REVOKED")) {
      throw new ApiError("This email already belongs to an active or invited team member.", 409);
    }
    const created = {
      ...DEMO_META,
      ...parsed,
      id: makeMockId("stf"),
      status: "INVITED" as const,
      invitedAt: new Date().toISOString(),
      joinedAt: null,
    };
    state.mutateDb((db) => ({ ...db, staff: [...db.staff, created] }));
    return created;
  },
  updateStatus(memberId: string, nextStatus: StaffStatus) {
    const state = guardMockAccess({ ownerOnly: true });
    const target = state.db.staff.find((m) => m.id === memberId);
    if (!target) throw new ApiError("Staff member not found.", 404);
    if (target.roleCode === "OWNER") throw new ApiError("The seller OWNER membership cannot be modified or revoked.", 409);
    state.mutateDb((db) => ({
      ...db,
      staff: db.staff.map((m) =>
        m.id === memberId
          ? { ...m, status: nextStatus, joinedAt: nextStatus === "ACTIVE" && !m.joinedAt ? new Date().toISOString() : m.joinedAt }
          : m
      ),
    }));
  },
};
