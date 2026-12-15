import { describe, expect, it } from "@jest/globals";
import { staff } from "@/data/staff.mock";
import { staffService } from "./staff.service";

describe("staff permissions", () => {
  it("only grants explicitly assigned permissions to active staff", () => {
    expect(staffService.can(staff[0], "orders.manage")).toBe(true);
    expect(staffService.can(staff[1], "orders.manage")).toBe(false);
    expect(staffService.can({ ...staff[0], status: "inactive" }, "orders.manage")).toBe(false);
  });
});
