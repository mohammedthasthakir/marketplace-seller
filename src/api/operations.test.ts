import { describe, expect, it } from "@jest/globals";
import { z } from "zod";
import { emptyPublicReference, confirmedWrites, profileUpdate, readSellerDetail, recordPath, staffInvite } from "./operations";

describe("Operational contracts", () => {
  it("uses the selected route record, never accepts an injected segment or multiple IDs", () => {
    expect(recordPath("orders", "actual-order-204")).toBe("/seller/orders/actual-order-204");
    expect(recordPath("support", "selected-thread")).toBe("/seller/support/conversations/selected-thread");
    expect(() => recordPath("branches", "../other-seller")).toThrow("invalid");
    expect(() => recordPath("settlements", ["multiple", "records"])).toThrow("invalid");
  });

  it("distinguishes confirmed empty reference data from an unknown payload", () => {
    expect(emptyPublicReference([])).toEqual([]);
    expect(() => emptyPublicReference([{ unknown: "row" }])).toThrow("Integration blocked");
  });

  it("does not read or mutate a protected resource without a seller session", async () => {
    await expect(readSellerDetail("orders", "actual-order-204", z.unknown())).rejects.toMatchObject({ status: 401 });
    await expect(confirmedWrites.markAllRead()).rejects.toMatchObject({ status: 401 });
  });

  it("does not accept legal identity as an editable profile field", () => {
    expect(profileUpdate.parse({ displayName: "Sample shop", legalBusinessName: "Uneditable" })).toEqual({ displayName: "Sample shop" });
    expect(profileUpdate.safeParse({ legalBusinessName: "Uneditable" }).success).toBe(false);
  });

  it("uses the backend's phone-based seller staff invitation contract", () => {
    expect(staffInvite.parse({ phone: "9876543210", roleCode: "SELLER_STAFF" }))
      .toEqual({ phone: "9876543210", roleCode: "SELLER_STAFF" });
    expect(staffInvite.safeParse({ email: "staff@example.test", roleCode: "SELLER_STAFF" }).success).toBe(false);
    expect(staffInvite.safeParse({ phone: "+919876543210", roleCode: "SELLER_STAFF" }).success).toBe(false);
  });
});
