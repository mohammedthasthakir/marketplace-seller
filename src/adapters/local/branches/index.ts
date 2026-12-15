import { z } from "zod";
import { ApiError } from "../../../api/client";
import { DEMO_META, makeMockId, type OperatingHourEntry, WEEK_DAYS } from "../../../mocks/factories";
import { guardMockAccess } from "../store";

export const branchFormSchema = z.object({
  name: z.string().trim().min(2, "Branch name is required.").max(180),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number."),
  email: z.email("Enter a valid branch email."),
  addressLine1: z.string().trim().min(5, "Street address is required.").max(255),
  locality: z.string().trim().min(2, "Locality is required.").max(120),
  city: z.string().trim().min(2, "City is required.").max(120),
  state: z.string().trim().min(2, "State is required.").max(120),
  postalCode: z.string().trim().regex(/^\d{6}$/, "Enter a 6-digit PIN code."),
  deliveryRadiusM: z.number().int().min(500).max(500_000),
  defaultPackageWeightKg: z.number().positive().max(1000),
  defaultPackageLengthCm: z.number().positive().max(1000),
  defaultPackageBreadthCm: z.number().positive().max(1000),
  defaultPackageHeightCm: z.number().positive().max(1000),
  businessLineCodes: z.array(z.string().min(1)).min(1, "Select at least one business line."),
});

export const holidaySchema = z.object({
  holidayDate: z.iso.date("Enter date as YYYY-MM-DD."),
  reason: z.string().trim().min(2, "Enter holiday reason.").max(200),
  isClosed: z.boolean(),
});

export const localBranchesAdapter = {
  list() {
    return guardMockAccess().db.branches;
  },
  getById(branchId: string) {
    const branch = guardMockAccess().db.branches.find((b) => b.id === branchId);
    if (!branch) throw new ApiError("Branch not found.", 404);
    return branch;
  },
  create(input: z.infer<typeof branchFormSchema>) {
    const state = guardMockAccess({ ownerOnly: true });
    const parsed = branchFormSchema.parse(input);
    const created = {
      ...DEMO_META,
      ...parsed,
      id: makeMockId("br"),
      branchCode: `${parsed.city.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`,
      status: "DRAFT" as const,
      isPrimary: state.db.branches.length === 0,
      acceptsOrders: false,
      countryCode: "IN" as const,
      latitude: 13.06,
      longitude: 80.25,
      operatingHours: WEEK_DAYS.map((dayOfWeek) => ({
        dayOfWeek,
        isClosed: dayOfWeek === "SUNDAY",
        opensAt: "09:00",
        closesAt: "19:00",
      })),
      holidays: [],
    };
    state.mutateDb((db) => ({ ...db, branches: [...db.branches, created] }));
    return created;
  },
  update(branchId: string, input: z.infer<typeof branchFormSchema>) {
    const state = guardMockAccess({ ownerOnly: true });
    const parsed = branchFormSchema.parse(input);
    state.mutateDb((db) => ({
      ...db,
      branches: db.branches.map((b) => (b.id === branchId ? { ...b, ...parsed } : b)),
    }));
  },
  saveOperatingHours(branchId: string, hours: OperatingHourEntry[]) {
    const state = guardMockAccess({ ownerOnly: true });
    if (hours.length !== 7) throw new ApiError("Operating hours must cover all 7 days.", 400);
    for (const h of hours) {
      if (!h.isClosed && (!/^\d{2}:\d{2}$/.test(h.opensAt) || !/^\d{2}:\d{2}$/.test(h.closesAt) || h.opensAt >= h.closesAt)) {
        throw new ApiError(`Invalid time range on ${h.dayOfWeek}. Closing time must follow opening time.`, 400);
      }
    }
    state.mutateDb((db) => ({
      ...db,
      branches: db.branches.map((b) => (b.id === branchId ? { ...b, operatingHours: hours } : b)),
    }));
  },
  addHoliday(branchId: string, input: z.infer<typeof holidaySchema>) {
    const state = guardMockAccess({ ownerOnly: true });
    const parsed = holidaySchema.parse(input);
    state.mutateDb((db) => ({
      ...db,
      branches: db.branches.map((b) =>
        b.id === branchId ? { ...b, holidays: [...b.holidays, { id: makeMockId("hol"), ...parsed }] } : b
      ),
    }));
  },
  removeHoliday(branchId: string, holidayId: string) {
    const state = guardMockAccess({ ownerOnly: true });
    state.mutateDb((db) => ({
      ...db,
      branches: db.branches.map((b) =>
        b.id === branchId ? { ...b, holidays: b.holidays.filter((h) => h.id !== holidayId) } : b
      ),
    }));
  },
  setStatus(branchId: string, action: "ACTIVATE" | "DEACTIVATE" | "CLOSE" | "SET_PRIMARY") {
    const state = guardMockAccess({ ownerOnly: true });
    const branch = state.db.branches.find((b) => b.id === branchId);
    if (!branch) throw new ApiError("Branch not found.", 404);
    if (action === "SET_PRIMARY") {
      if (branch.status === "CLOSED") throw new ApiError("Closed branches cannot be set as primary.", 409);
      state.mutateDb((db) => ({
        ...db,
        branches: db.branches.map((b) => ({ ...b, isPrimary: b.id === branchId })),
      }));
      return;
    }
    const nextStatus = action === "ACTIVATE" ? "ACTIVE" : action === "DEACTIVATE" ? "INACTIVE" : "CLOSED";
    state.mutateDb((db) => ({
      ...db,
      branches: db.branches.map((b) =>
        b.id === branchId ? { ...b, status: nextStatus, acceptsOrders: nextStatus === "ACTIVE" } : b
      ),
    }));
  },
};
