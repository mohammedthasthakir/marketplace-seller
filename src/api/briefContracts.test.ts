import { describe, expect, it } from "@jest/globals";
import { canSubmitApplication, createApplicationDto } from "./application";
import { queryParameters } from "./client";
import { notificationPreference, periodDays, productFilters } from "./sellerReads";
import { offerCreate, orderRejection, stockChange } from "./workspace";
import { offerActions } from "./workspace";
import { parseSellerIdentity } from "../auth";

describe("Contracts specified in the Partlane brief", () => {
  it("accepts seller membership from guarded /auth/me only", () => {
    const id = "44c511a5-557b-4be1-86af-05a2cbbe43a0";
    const user = { userId: id, sessionId: id, appContext: "SELLER", sellerId: id, roles: ["SELLER_STAFF"] };
    expect(parseSellerIdentity({ user }).sellerId).toBe(id);
    expect(() => parseSellerIdentity({ user: { ...user, appContext: "CUSTOMER" } })).toThrow();
    expect(() => parseSellerIdentity({ user: { ...user, sellerId: undefined } })).toThrow();
    expect(() => parseSellerIdentity({ user: { ...user, roles: ["CUSTOMER"] } })).toThrow();
  });
  it("only presents source-supported offer transitions", () => {
    expect(offerActions("DRAFT")).toEqual(["submit", "archive"]);
    expect(offerActions("PAUSED")).toEqual(["resume", "archive"]);
    expect(offerActions("PENDING_REVIEW")).toEqual([]);
    expect(offerActions("ARCHIVED")).toEqual([]);
  });
  it("serializes documented application fields only", () => {
    expect(createApplicationDto.parse({ businessName: "  Example  ", legalType: "PRIVATE_LIMITED", gstDeclaration: "REGISTERED", sellerId: "discarded", status: "APPROVED" }))
      .toEqual({ businessName: "Example", legalType: "PRIVATE_LIMITED", gstDeclaration: "REGISTERED" });
    expect(createApplicationDto.safeParse({ businessName: "Example", legalType: "COMPANY" }).success).toBe(false);
  });

  it("fails closed for absent agreements, blockers, unknown states and missing submit flags", () => {
    const id = "44c511a5-557b-4be1-86af-05a2cbbe43a0";
    const draft = { status: "APPLIED", submittedAt: null } as const;
    const checklist = { canSubmit: true, blockers: [], requirementsConfigured: true,
      documents: [{ requirementId: id, documentType: { code: "PAN", name: "PAN" }, required: true, requiresExpiryDate: false, satisfied: true, document: null }],
      agreement: { id, accepted: true, documentUrl: "https://example.org/current.pdf" } };
    expect(canSubmitApplication(draft, checklist)).toBe(true);
    expect(canSubmitApplication({ ...draft, status: "APPROVED" }, checklist)).toBe(false);
    expect(canSubmitApplication(draft, { ...checklist, blockers: ["KYC missing"] })).toBe(false);
    expect(canSubmitApplication(draft, { ...checklist, agreement: null })).toBe(false);
    expect(canSubmitApplication(draft, { ...checklist, canSubmit: undefined })).toBe(false);
  });

  it("uses exact offer policy field names and enum values", () => {
    const raw = { productId: "44c511a5-557b-4be1-86af-05a2cbbe43a0", sellerSku: "EXAMPLE", condition: "USED", price: 499, afterSalesPolicy: { returnWindowDays: 3, replacementWindowDays: 8, warrantyMonths: 1, returnTerms: "Example", terms: "unknown" } };
    expect(offerCreate.parse(raw).afterSalesPolicy).toEqual({ returnWindowDays: 3, replacementWindowDays: 8, warrantyMonths: 1, returnTerms: "Example" });
    expect(offerCreate.safeParse({ ...raw, condition: "LIKE_NEW" }).success).toBe(false);
  });

  it("enforces stock reason, rejection-key and notification constraints", () => {
    expect(orderRejection.safeParse({ idempotencyKey: "long enough but invalid" }).success).toBe(false);
    expect(stockChange.safeParse({ quantityChange: -1, movementType: "MANUAL_ADJUSTMENT", reason: "x" }).success).toBe(false);
    expect(notificationPreference.safeParse({ category: "SECURITY", channel: "IN_APP", enabled: false }).success).toBe(true);
    expect(notificationPreference.safeParse({ category: "ORDERS", channel: "IN_APP", enabled: false }).success).toBe(false);
  });

  it("omits empty query values and bounds report periods and catalogue pages", () => {
    expect(queryParameters(productFilters.parse({ search: "   " }))).toEqual({ page: 1, limit: 20 });
    expect(productFilters.safeParse({ limit: 101 }).success).toBe(false);
    expect(periodDays.safeParse(366).success).toBe(false);
    expect(queryParameters({ enabled: false, index: 0, missing: null, invalid: NaN })).toEqual({ enabled: false, index: 0 });
  });
});
