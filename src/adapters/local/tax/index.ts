import { z } from "zod";
import { ApiError } from "../../../api/client";
import { DEMO_META, makeMockId } from "../../../mocks/factories";
import { guardMockAccess } from "../store";

export const taxSchema = z.object({
  gstin: z.string().trim().toUpperCase().regex(/^(0[1-9]|[12]\d|3[0-8])[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[A-Z0-9]$/, "Enter a valid 15-character demo GSTIN."),
  legalName: z.string().trim().min(2).max(180),
  effectiveFrom: z.iso.date(),
  effectiveTo: z.union([z.literal(""), z.iso.date()]),
}).refine((row) => !row.effectiveTo || row.effectiveTo >= row.effectiveFrom, { path: ["effectiveTo"], message: "End date cannot be before start date." });

export const localTaxAdapter = {
  create(input: z.input<typeof taxSchema>) {
    const state = guardMockAccess({ ownerOnly: true });
    const data = taxSchema.parse(input);
    if (state.db.gstRegistrations.some((row) => row.gstin === data.gstin)) throw new ApiError("This demo GSTIN is already registered.", 409);
    const row = { ...DEMO_META, ...data, id: makeMockId("gst"), gstinLastFour: data.gstin.slice(-4), stateCode: data.gstin.slice(0, 2), simulatedStatus: "PENDING_DEMO_REVIEW" as const, mappedBranchIds: [], createdAt: new Date().toISOString() };
    state.mutateDb((db) => ({ ...db, gstRegistrations: [row, ...db.gstRegistrations] }));
  },
  map(id: string, branchId: string, assigned: boolean) {
    const state = guardMockAccess({ ownerOnly: true });
    const branch = state.db.branches.find((row) => row.id === branchId);
    const row = state.db.gstRegistrations.find((entry) => entry.id === id);
    if (!row || !branch) throw new ApiError("Registration or branch not found.", 404);
    state.mutateDb((db) => ({ ...db, gstRegistrations: db.gstRegistrations.map((entry) => entry.id === id ? { ...entry, mappedBranchIds: assigned ? [...new Set([...entry.mappedBranchIds, branchId])] : entry.mappedBranchIds.filter((value) => value !== branchId) } : entry) }));
  },
};
