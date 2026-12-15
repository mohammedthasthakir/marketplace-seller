import { describe, expect, it, jest } from "@jest/globals";
import { z } from "zod";
import { QueryClient } from "@tanstack/react-query";
import { at, days, hours, integerInput, newIntentKey, order, orderPage, read, refreshAfterWrite, scoped, uncertain, write } from "./liveOperations";
import { decodePublicReference } from "./operations";
import { rejectionIntent, stockAfterDelta } from "./workspace";
import { api } from "../auth";

jest.mock("../auth", () => ({ api: { get: jest.fn(), write: jest.fn() } }));
const seller = "10000000-0000-4000-8000-000000000001";
const row = "10000000-0000-4000-8000-000000000002";

describe("Source-checked seller operations", () => {
  it("decodes paginated orders without replacing rejected responses with empty state", async () => {
    jest.mocked(api.get).mockResolvedValueOnce({ success: true, data: { data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } } });
    expect((await read("/seller/orders", orderPage, undefined, { page: 1 })).data).toEqual([]);
    expect(api.get).toHaveBeenCalledWith("/seller/orders", "seller", undefined, { page: 1 });
    const denied = Object.assign(new Error("Forbidden"), { status: 403 });
    jest.mocked(api.get).mockRejectedValueOnce(denied);
    await expect(read("/seller/orders", orderPage)).rejects.toBe(denied);
    jest.mocked(api.get).mockResolvedValueOnce({ unexpected: [] });
    await expect(read("/seller/orders", orderPage)).rejects.toThrow("Integration blocked");
  });
  it("preserves the server-returned acceptance deadline without deriving one from configuration", () => {
    const acceptanceDeadline = "2026-12-15T10:00:00.000Z";
    expect(order.parse({
      id: seller, orderNumber: "PL-1", status: "PENDING_SELLER_ACCEPTANCE", paymentStatus: "PAID",
      currency: "INR", grandTotal: "150.00", acceptanceDeadline, items: [], shipments: [],
    }).acceptanceDeadline).toBe(acceptanceDeadline);
  });
  it("uses authenticated seller and selected registration IDs in the scoped mapping route", async () => {
    const path = scoped(seller, "tax-registrations");
    await write(`${at(path, row)}/branches`, "POST", { branchId: row, effectiveFrom: "2026-01-01" });
    expect(api.write).toHaveBeenCalledWith(`/seller/${seller}/tax-registrations/${row}/branches`, "POST", "seller", { branchId: row, effectiveFrom: "2026-01-01" });
    expect(() => at(path, "../other")).toThrow();
  });
  it("accepts seven unique days and rejects reversed times or repeated days", () => {
    const entries = days.map((dayOfWeek) => ({ dayOfWeek, isClosed: true }));
    expect(hours.safeParse(entries).success).toBe(true);
    expect(hours.safeParse([...entries.slice(0, 6), entries[0]]).success).toBe(false);
    expect(hours.safeParse([{ dayOfWeek: "MONDAY", isClosed: false, opensAt: "18:00", closesAt: "09:00" }, ...entries.slice(1)]).success).toBe(false);
  });
  it("preserves nested category options and distinguishes bad response shapes", () => {
    expect(decodePublicReference("categories", [{ id: seller, name: "Parts", children: [{ id: row, name: "Brakes", children: [] }] }]))
      .toEqual([{ id: seller, name: "Parts" }, { id: row, name: "Parts / Brakes" }]);
    expect(decodePublicReference("brands", [])).toEqual([]);
    expect(() => decodePublicReference("brands", [{}])).toThrow();
  });
  it("preserves exact quantities and a valid idempotency key across an explicit retry", () => {
    const intent = rejectionIntent(newIntentKey(), "Part no longer available");
    expect(Object.isFrozen(intent)).toBe(true);
    expect(intent.idempotencyKey).toMatch(/^[A-Za-z0-9_-]{10,180}$/);
    expect(rejectionIntent(intent.idempotencyKey, intent.reasonDetails)).toEqual(intent);
    expect(uncertain({ status: 503 })).toBe(true);
    expect(uncertain({ status: 403 })).toBe(false);
    expect(integerInput("")).toBeNaN();
    expect(integerInput("-2")).toBe(-2);
    expect(() => stockAfterDelta(10, 8, -3)).toThrow("reserved");
  });
  it("passes through server CSV rather than synthesizing an export", async () => {
    jest.mocked(api.get).mockResolvedValueOnce("order,net\nPL-1,1.00");
    await expect(read("/seller/earnings/export", z.string())).resolves.toBe("order,net\nPL-1,1.00");
  });
  it("invalidates only the active seller cache after a successful write", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
    const key = ["seller", seller, "orders"];
    const unrelated = ["seller", row, "orders"];
    client.setQueryData(key, []);
    client.setQueryData(unrelated, []);
    await expect(refreshAfterWrite(client, seller, async () => { throw new Error("Failure"); }, () => true)).rejects.toThrow("Failure");
    expect(client.getQueryState(key)?.isInvalidated).toBe(false);
    await refreshAfterWrite(client, seller, async () => true, () => true);
    expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    expect(client.getQueryState(unrelated)?.isInvalidated).toBe(false);
    client.clear();
  });
});
