import AsyncStorage from "@react-native-async-storage/async-storage";
import { beforeEach, expect, it, jest } from "@jest/globals";
import { localAuthAdapter } from "./auth";
import { localBranchesAdapter } from "./branches";
import { localCatalogueAdapter } from "./catalogue";
import { localDashboardAdapter } from "./dashboard";
import { localFinanceAdapter } from "./finance";
import { localInventoryAdapter } from "./inventory";
import { localNotificationsAdapter } from "./notifications";
import { localOffersAdapter } from "./offers";
import { localOnboardingAdapter } from "./onboarding";
import { localOrdersAdapter } from "./orders";
import { localPayoutsAdapter } from "./payouts";
import { localProductsAdapter } from "./products";
import { localProfileAdapter } from "./profile";
import { localReturnsAdapter } from "./returns";
import { localShipmentsAdapter } from "./shipments";
import { MOCK_STORAGE_KEY, retryMockStorage, useMockStorageIssue, useMockStore } from "./store";
import { localSupportAdapter } from "./support";
import { localTaxAdapter } from "./tax";
import { localTeamAdapter } from "./team";

const state = () => useMockStore.getState();

beforeEach(async () => {
  await useMockStore.persist.rehydrate();
  state().resetDemoData();
});

it("keeps settings and notification switches after rehydration without moving the notification row", async () => {
  const previous = state().db.notificationPreferences;
  const index = previous.findIndex((row) => row.channel === "IN_APP");
  const row = previous[index];
  state().mutatePreferences({ compactTables: true, lowStockBanner: false, currencyDisplay: "CODE" });
  localNotificationsAdapter.preference(row.category, !row.enabled);
  await useMockStore.persist.rehydrate();
  expect(state().preferences).toMatchObject({ compactTables: true, lowStockBanner: false, currencyDisplay: "CODE" });
  expect(state().db.notificationPreferences[index]).toEqual({ ...row, enabled: !row.enabled });
  expect(state().db.notificationPreferences.length).toBe(previous.length);
});

it("reports a failed write, preserves the current session and retries it", async () => {
  await useMockStore.persist.rehydrate();
  jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error("disk full"));
  await useMockStore.setState({ preferences: { ...state().preferences, lowStockBanner: false } });
  expect(useMockStorageIssue.getState().issue).toBe("write");
  expect(state().preferences.lowStockBanner).toBe(false);
  await retryMockStorage();
  expect(useMockStorageIssue.getState().issue).toBeNull();
  expect(JSON.parse((await AsyncStorage.getItem(MOCK_STORAGE_KEY)) ?? "{}").state.preferences.lowStockBanner).toBe(false);
});

it("reports a failed read and retries without replacing saved data", async () => {
  await useMockStore.setState({ activeBranchId: state().db.branches[0].id });
  const saved = await AsyncStorage.getItem(MOCK_STORAGE_KEY);
  jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error("unavailable"));
  await useMockStore.persist.rehydrate();
  expect(useMockStorageIssue.getState().issue).toBe("read");
  await retryMockStorage();
  expect(useMockStorageIssue.getState().issue).toBeNull();
  expect(await AsyncStorage.getItem(MOCK_STORAGE_KEY)).toBe(saved);
});

it("supports the local OTP, MFA and onboarding validation flows", async () => {
  const { phone } = await localAuthAdapter.requestPhoneOtp("9876501234");
  await expect(localAuthAdapter.verifyPhoneOtp(phone, "000000")).rejects.toThrow();
  await localAuthAdapter.verifyPhoneOtp(phone, "123456");
  expect(state().auth.applicantVerified).toBe(true);
  expect(() => localOnboardingAdapter.saveBusinessLines([])).toThrow();
  localOnboardingAdapter.saveBusinessLines([state().db.businessLines[0].code]);
  expect(localOnboardingAdapter.getBlockers()).not.toContain("Select at least one business line.");
  expect((await localAuthAdapter.loginWithCredentials({ identifier: "owner@partlane.example", password: "demo-password", requireMfaStep: true })).outcome).toBe("MFA_REQUIRED");
  await localAuthAdapter.verifyMfaCode("123456");
  expect(state().auth.signedIn).toBe(true);
});

it("keeps catalogue edits, branch hours and related inventory readable", () => {
  const { db } = state();
  expect(localCatalogueAdapter.getReferences().categories).not.toHaveLength(0);
  const product = db.products[0];
  const updated = localProductsAdapter.update(product.id, { ...product, name: "Updated demo product" });
  expect(localProductsAdapter.list({ search: updated.name })[0].id).toBe(product.id);
  const branch = db.branches[0];
  localBranchesAdapter.saveOperatingHours(branch.id, branch.operatingHours);
  expect(localBranchesAdapter.getById(branch.id)).toBeDefined();
  expect(localInventoryAdapter.list()).not.toHaveLength(0);
  expect(localOffersAdapter.list()).not.toHaveLength(0);
  expect(localTeamAdapter.list()).not.toHaveLength(0);
});

it("progresses an order through packing and courier delivery; rejects invalid returns", () => {
  const order = state().db.orders.find((row) => row.status === "PENDING_SELLER_ACCEPTANCE" && !state().db.shipments.some((shipment) => shipment.orderId === row.id))!;
  localOrdersAdapter.transition(order.id, "accept");
  const processing = localOrdersAdapter.transition(order.id, "process");
  expect(() => localOrdersAdapter.transition(order.id, "pack", { quantities: {} })).toThrow();
  localOrdersAdapter.transition(order.id, "pack", { quantities: Object.fromEntries(processing.items.map((item) => [item.id, item.acceptedQuantity])) });
  localOrdersAdapter.transition(order.id, "ready");
  const shipment = localShipmentsAdapter.create(order.id, { weightKg: 1, lengthCm: 20, breadthCm: 15, heightCm: 10 });
  for (let step = 0; step < 4; step++) localShipmentsAdapter.advance(shipment.id);
  expect(state().db.orders.find((row) => row.id === order.id)?.status).toBe("DELIVERED");
  expect(() => localReturnsAdapter.update("missing", "approve")).toThrow();
  const requested = state().db.returns.find((row) => row.status === "REQUESTED")!;
  localReturnsAdapter.update(requested.id, "reject", { reason: "Demo mismatch" });
  expect(state().db.returns.find((row) => row.id === requested.id)?.status).toBe("REJECTED");
});

it("exercises finance, tax, payout, support and profile against mock data", () => {
  const { db } = state();
  expect(localDashboardAdapter.getSummary(365).totalOrders).toBeGreaterThan(0);
  expect(localFinanceAdapter.summary().gross).toBeGreaterThan(0);
  expect(localFinanceAdapter.csv()).toContain(db.orders[0].orderNumber);
  const gst = db.gstRegistrations[0];
  const branch = db.branches.find((row) => gst.mappedBranchIds.includes(row.id))!;
  localTaxAdapter.map(gst.id, branch.id, false);
  expect(state().db.gstRegistrations[0].mappedBranchIds).not.toContain(branch.id);
  expect(() => localPayoutsAdapter.create({ maskedAccountNumber: "123456789" })).toThrow();
  const ticket = localSupportAdapter.create({ subject: "Local test ticket", category: "Orders & Fulfilment", message: "A demo message." });
  localSupportAdapter.draft(ticket.id, "Draft reply");
  localSupportAdapter.reply(ticket.id, "Draft reply");
  expect(state().db.supportConversations[0]).toMatchObject({ draftReply: "", status: "WAITING_FOR_SUPPORT" });
  localProfileAdapter.update({ ...db.profile, displayName: "Updated seller" });
  expect(state().db.profile.displayName).toBe("Updated seller");
});
