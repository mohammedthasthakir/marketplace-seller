import { describe, expect, it, jest } from "@jest/globals";
import { payoutCreate, rejectionIntent, returnInspection, shipmentCreate, stockAfterDelta, stockChange } from "./workspace";
import { uploadThenComplete, type SignedUpload } from "../adapters/uploadContract";
import type { UploadFile } from "../adapters/filePicker";

const recordId = "44c511a5-557b-4be1-86af-05a2cbbe43a0";
const file: UploadFile = { name: "document.pdf", mimeType: "application/pdf", size: 10, uri: "file://test.pdf" };
const target: SignedUpload = { url: "https://storage.example/test", method: "PUT", headers: { "Content-Type": "application/pdf" }, storageKey: "key" };

describe("Seller mutation boundaries", () => {
  it("keeps reserved units intact and validates stock receipts", () => {
    expect(stockAfterDelta(12, 4, -8)).toBe(4);
    expect(() => stockAfterDelta(12, 4, -9)).toThrow("reserved");
    expect(() => stockAfterDelta(12, 0, -13)).toThrow();
    expect(stockChange.safeParse({ quantityChange: -1, movementType: "STOCK_RECEIVED", reason: "Test" }).success).toBe(false);
  });

  it("preserves the rejection body for the same intent", () => {
    const intent = rejectionIntent("order-action-001", "Item unavailable");
    expect(JSON.parse(JSON.stringify(intent))).toEqual({ idempotencyKey: "order-action-001", reasonDetails: "Item unavailable" });
    expect(Object.isFrozen(intent)).toBe(true);
    expect(() => rejectionIntent("short")).toThrow();
  });

  it("omits unsupported full account number and rejects unmasked values", () => {
    const fields = { providerCode: "provider", beneficiaryReference: "reference" };
    expect(payoutCreate.safeParse({ ...fields, maskedAccountNumber: "123456789000" }).success).toBe(false);
    expect(payoutCreate.parse({ ...fields, accountNumber: "123456789000" })).toEqual(fields);
  });

  it("keeps inspection quantities within what was received and requires all or no dimensions", () => {
    expect(returnInspection.safeParse({ items: [{ returnRequestItemId: recordId, receivedQuantity: 1, refundableQuantity: 2, restockableQuantity: 0 }] }).success).toBe(false);
    expect(shipmentCreate.safeParse({ items: [{ orderItemId: recordId, quantity: 1 }], weightKg: 1 }).success).toBe(false);
    expect(shipmentCreate.safeParse({ items: [{ orderItemId: recordId, quantity: 1 }] }).success).toBe(true);
  });
});

describe("Signed upload workflow", () => {
  it("completes only after transferring bytes", async () => {
    const complete = jest.fn(async () => {});
    const transfer = jest.fn(async () => { expect(complete).not.toHaveBeenCalled(); });
    const signal = new AbortController().signal;
    await uploadThenComplete(target, file, signal, transfer, complete, jest.fn());
    expect(transfer).toHaveBeenCalledTimes(1);
    expect(complete).toHaveBeenCalledWith({ storageKey: "key", originalName: "document.pdf" }, signal);
  });

  it("does not complete a failed or cancelled transfer or forward authorization to storage", async () => {
    const controller = new AbortController();
    const complete = jest.fn();
    const send = jest.fn(async () => { throw new Error("storage failed"); });
    await expect(uploadThenComplete(target, file, controller.signal, send, complete, jest.fn())).rejects.toThrow("storage failed");
    await expect(uploadThenComplete(target, file, controller.signal, async () => controller.abort(), complete, jest.fn())).rejects.toThrow("cancelled");
    await expect(uploadThenComplete({ ...target, headers: { Authorization: "Bearer forbidden" } }, file, new AbortController().signal, send, complete, jest.fn())).rejects.toThrow("unsupported");
    expect(send).toHaveBeenCalledTimes(1);
    expect(complete).not.toHaveBeenCalled();
  });
});
