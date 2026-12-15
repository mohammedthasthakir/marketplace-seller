import { buildEarningsCsv } from "../../../mocks/factories";
import { guardMockAccess } from "../store";

export const localFinanceAdapter = {
  summary() {
    const { db } = guardMockAccess();
    const total = (statuses: string[]) => db.settlements.filter((row) => statuses.includes(row.status)).reduce((sum, row) => sum + row.netAmount, 0);
    return { gross: db.settlements.reduce((sum, row) => sum + row.grossAmount, 0), commission: db.settlements.reduce((sum, row) => sum + row.commissionAmount, 0), paid: total(["PAID"]), pending: total(["PROCESSING", "APPROVED", "PAYOUT_PENDING"]), held: db.holds.filter((row) => row.status === "ACTIVE").reduce((sum, row) => sum + row.amount, 0) };
  },
  csv() { return buildEarningsCsv(guardMockAccess().db.orders); },
};
