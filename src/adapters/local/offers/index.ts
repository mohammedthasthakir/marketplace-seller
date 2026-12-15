import { z } from "zod";
import { ApiError } from "../../../api/client";
import { DEMO_META, makeMockId, type OfferStatus } from "../../../mocks/factories";
import { guardMockAccess } from "../store";

export const offerFormSchema = z.object({
  productId: z.string().min(1, "Select a product."),
  branchIds: z.array(z.string().min(1)).min(1, "Assign at least one branch."),
  sellerSku: z.string().trim().min(3, "Enter an offer SKU.").max(60),
  titleOverride: z.string().trim().max(200).optional(),
  condition: z.enum(["NEW", "REFURBISHED", "USED"]),
  compareAtPrice: z.number().positive("Compare-at / MRP must be positive."),
  discountPercent: z.number().min(0, "Discount cannot be negative.").max(80, "Discount cannot exceed 80%."),
  startDate: z.iso.date("Enter start date as YYYY-MM-DD."),
  endDate: z.iso.date("Enter end date as YYYY-MM-DD."),
  returnWindowDays: z.number().int().min(0).max(90),
  replacementWindowDays: z.number().int().min(0).max(365),
  warrantyMonths: z.number().int().min(0).max(120),
  status: z.enum(["DRAFT", "ACTIVE", "PENDING_REVIEW"]).optional(),
}).refine((v) => v.endDate >= v.startDate, { path: ["endDate"], message: "End date must be on or after start date." });

const nextStatus = { SUBMIT: "PENDING_REVIEW", APPROVE: "ACTIVE", REJECT: "REJECTED", PAUSE: "PAUSED", RESUME: "ACTIVE", ARCHIVE: "ARCHIVED" } as const;
type OfferAction = keyof typeof nextStatus;
const allowed: Record<OfferStatus, OfferAction[]> = {
  DRAFT: ["SUBMIT", "ARCHIVE"], PENDING_REVIEW: ["APPROVE", "REJECT", "ARCHIVE"], ACTIVE: ["PAUSE", "ARCHIVE"],
  PAUSED: ["RESUME", "ARCHIVE"], REJECTED: ["SUBMIT", "ARCHIVE"], ARCHIVED: [],
};
function validateReferences(state: ReturnType<typeof guardMockAccess>, input: z.infer<typeof offerFormSchema>, id?: string) {
  if (!state.db.products.some((row) => row.id === input.productId) || input.branchIds.some((key) => !state.db.branches.some((row) => row.id === key && row.status !== "CLOSED"))) throw new ApiError("Choose an existing product and non-closed branches.", 400);
  if (state.db.offers.some((row) => row.id !== id && row.sellerSku.toLowerCase() === input.sellerSku.toLowerCase())) throw new ApiError("This offer SKU is already in use.", 409);
}

export const localOffersAdapter = {
  actions(status: OfferStatus) { return allowed[status]; },
  list(statusFilter?: OfferStatus | "ALL") {
    const state = guardMockAccess();
    return state.db.offers
      .filter((o) => {
        if (state.activeBranchId && !o.branchIds.includes(state.activeBranchId)) return false;
        if (statusFilter && statusFilter !== "ALL" && o.status !== statusFilter) return false;
        return true;
      })
      .map((offer) => ({
        ...offer,
        productName: state.db.products.find((p) => p.id === offer.productId)?.name ?? "Product",
      }));
  },
  getById(offerId: string) {
    const state = guardMockAccess();
    const offer = state.db.offers.find((o) => o.id === offerId);
    if (!offer) throw new ApiError("Offer not found.", 404);
    return {
      offer,
      product: state.db.products.find((p) => p.id === offer.productId),
      branches: state.db.branches.filter((b) => offer.branchIds.includes(b.id)),
    };
  },
  create(input: z.infer<typeof offerFormSchema>) {
    const state = guardMockAccess();
    const parsed = offerFormSchema.parse(input);
    validateReferences(state, parsed);
    const price = Math.max(1, Math.round(parsed.compareAtPrice * (1 - parsed.discountPercent / 100)));
    const created = {
      ...DEMO_META,
      ...parsed,
      id: makeMockId("off"),
      price,
      currency: "INR" as const,
      status: "DRAFT" as const,
      updatedAt: new Date().toISOString(),
    };
    state.mutateDb((db) => ({ ...db, offers: [created, ...db.offers] }));
    return created;
  },
  update(offerId: string, input: z.infer<typeof offerFormSchema>) {
    const state = guardMockAccess();
    const parsed = offerFormSchema.parse(input);
    const target = state.db.offers.find((o) => o.id === offerId);
    if (!target) throw new ApiError("Offer not found.", 404);
    if (target.status === "ARCHIVED") throw new ApiError("Archived offers are read-only.", 409);
    validateReferences(state, parsed, offerId);
    const price = Math.max(1, Math.round(parsed.compareAtPrice * (1 - parsed.discountPercent / 100)));
    state.mutateDb((db) => ({
      ...db,
      offers: db.offers.map((o) =>
        o.id === offerId ? { ...o, ...parsed, price, status: o.status, updatedAt: new Date().toISOString() } : o
      ),
    }));
    return this.getById(offerId).offer;
  },
  transition(offerId: string, action: OfferAction) {
    const state = guardMockAccess();
    const offer = state.db.offers.find((o) => o.id === offerId);
    if (!offer) throw new ApiError("Offer not found.", 404);
    if (!allowed[offer.status].includes(action)) throw new ApiError("This transition is not allowed for the current offer status.", 409);
    const next = nextStatus[action];
    state.mutateDb((db) => ({
      ...db,
      offers: db.offers.map((o) => (o.id === offerId ? { ...o, status: next, updatedAt: new Date().toISOString() } : o)),
    }));
    return next;
  },
};
