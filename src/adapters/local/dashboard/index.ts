import { availableStock } from "../../../mocks/factories";
import { guardMockAccess } from "../store";

export const localDashboardAdapter = {
  getSummary(days = 30) {
    const state = guardMockAccess();
    const branchId = state.activeBranchId;
    const latestOrderMs = state.db.orders.length ? Math.max(...state.db.orders.map((order) => Date.parse(order.createdAt))) : Date.now();
    const cutoff = latestOrderMs - days * 86_400_000;

    const branchOrders = state.db.orders.filter(
      (o) => (!branchId || o.branchId === branchId) && Date.parse(o.createdAt) >= cutoff
    );
    const paidOrders = branchOrders.filter((o) => o.paymentStatus === "PAID" && !["REJECTED", "CANCELLED"].includes(o.status));
    const totalSales = paidOrders.reduce((sum, o) => sum + o.grandTotal, 0);

    const branchInventory = state.db.inventory.filter((i) => !branchId || i.branchId === branchId);
    const outOfStock = branchInventory.filter((i) => availableStock(i) === 0).length;
    const lowStock = branchInventory.filter((i) => {
      const avail = availableStock(i);
      return avail > 0 && avail <= i.lowStockThreshold;
    }).length;

    const pendingReturns = state.db.returns.filter(
      (r) => (!branchId || r.branchId === branchId) && r.status === "REQUESTED"
    ).length;

    const activeOffers = state.db.offers.filter((o) => !branchId || o.branchIds.includes(branchId));
    const activeHolds = state.db.holds.filter((h) => h.status === "ACTIVE");
    const paidSettlements = state.db.settlements.filter((s) => s.status === "PAID");
    const pendingSettlements = state.db.settlements.filter((s) => ["PROCESSING", "APPROVED", "PAYOUT_PENDING"].includes(s.status));

    const dailyMap = new Map<string, { day: string; sales: number; count: number }>();
    paidOrders.forEach((o) => {
      const day = o.createdAt.slice(0, 10);
      const prev = dailyMap.get(day) ?? { day, sales: 0, count: 0 };
      dailyMap.set(day, { day, sales: prev.sales + o.grandTotal, count: prev.count + 1 });
    });
    const salesChart = [...dailyMap.values()].sort((a, b) => a.day.localeCompare(b.day)).slice(-7);

    return {
      days,
      branchId,
      totalOrders: branchOrders.length,
      byStatus: branchOrders.reduce<Record<string, number>>((counts, order) => ({ ...counts, [order.status]: (counts[order.status] ?? 0) + 1 }), {}),
      paidOrdersCount: paidOrders.length,
      totalSales,
      pendingAcceptance: branchOrders.filter((o) => o.status === "PENDING_SELLER_ACCEPTANCE").length,
      readyForPickup: branchOrders.filter((o) => o.status === "READY_FOR_PICKUP").length,
      lowStock,
      outOfStock,
      pendingReturns,
      activeOffersCount: activeOffers.filter((o) => o.status === "ACTIVE").length,
      pendingOffersCount: activeOffers.filter((o) => o.status === "PENDING_REVIEW").length,
      paidSettlementTotal: paidSettlements.reduce((s, x) => s + x.netAmount, 0),
      pendingSettlementCount: pendingSettlements.length,
      activeHoldsCount: activeHolds.length,
      activeHoldsAmount: activeHolds.reduce((s, x) => s + x.amount, 0),
      salesChart,
      recentOrders: [...branchOrders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6),
    };
  },
};
