import { describe, expect, it } from "@jest/globals";
import { branchSchema, productSchema, supportTicketSchema } from "./forms";

describe("form schemas", () => {
  it("validates Chennai branch details", () => {
    expect(
      branchSchema.safeParse({
        name: "Pudhupet",
        address: "12 General Patters Road, Chennai 600002",
        phone: "+919840148210",
      }).success,
    ).toBe(true);
  });

  it("rejects a selling price above MRP", () => {
    expect(
      productSchema.safeParse({
        masterProductId: "master-bosch-pad",
        sku: "BP-BOS-0148",
        price: 2500,
        mrp: 2200,
      }).success,
    ).toBe(false);
  });

  it("requires useful support detail", () => {
    expect(
      supportTicketSchema.safeParse({
        subject: "Pickup delay",
        category: "Orders",
        description: "Too short",
      }).success,
    ).toBe(false);
  });
});
