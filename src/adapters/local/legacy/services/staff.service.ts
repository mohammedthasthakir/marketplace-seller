import { staff } from "@/data/staff.mock";
import type { StaffMember } from "@/types/domain";
import { respond } from "./mock-client";

export const staffService = {
  getStaff: () => respond(staff),
  inviteStaff: (input: Omit<StaffMember, "id" | "status">) =>
    respond(
      { ...input, id: `staff-${Date.now()}`, status: "invited" as const },
      "Staff invitation sent.",
    ),
  can: (member: StaffMember, permission: string) =>
    member.status === "active" && member.permissions.includes(permission),
};
