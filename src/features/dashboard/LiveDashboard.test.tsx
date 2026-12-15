import { expect, it, jest } from "@jest/globals";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react-native";
import { Text as MockText, View as MockView } from "react-native";
import { LiveDashboard } from "./Dashboard";

const mockGetDashboard = jest.fn<() => Promise<unknown>>();
const mockRead = jest.fn<() => Promise<unknown>>();

jest.mock("lucide-react-native", () => ({
  ArrowUpRight: () => null, Banknote: () => null, Boxes: () => null, ClipboardList: () => null,
  PackageCheck: () => null, Plus: () => null, RotateCcw: () => null, Tag: () => null, TriangleAlert: () => null,
}));
jest.mock("react-native-svg", () => ({
  __esModule: true, default: () => null, Circle: () => null, Defs: () => null,
  LinearGradient: () => null, Path: () => null, Stop: () => null,
}));
jest.mock("../../adapters/local/store", () => ({
  useMockStore: () => { throw new Error("Live dashboard must not read mock data."); },
}));
jest.mock("../../adapters/local/dashboard", () => ({ localDashboardAdapter: {} }));
jest.mock("../../auth", () => ({ useAccess: (select: (state: { sellerId: string }) => unknown) => select({ sellerId: "seller-id" }) }));
jest.mock("../../api/sellerReads", () => ({ getDashboard: () => mockGetDashboard() }));
jest.mock("../../api/liveOperations", () => ({ orderPage: {}, read: () => mockRead() }));
jest.mock("../../components/ui/demo", () => ({
  Button: ({ label }: { label: string }) => <MockText>{label}</MockText>,
  Copy: ({ children }: { children: React.ReactNode }) => <MockText>{children}</MockText>,
  Disclosure: ({ children }: { children: React.ReactNode }) => <MockView>{children}</MockView>,
  Facts: ({ items }: { items: { label: string; value: React.ReactNode }[] }) => <MockView>{items.map((item) => <MockText key={item.label}>{item.label}: {item.value}</MockText>)}</MockView>,
  Panel: ({ title, children }: { title: string; children: React.ReactNode }) => <MockView><MockText>{title}</MockText>{children}</MockView>,
  Rows: ({ rows }: { rows: { id: string; title: string }[] }) => <MockView>{rows.map((row) => <MockText key={row.id}>{row.title}</MockText>)}</MockView>,
  Select: ({ label }: { label: string }) => <MockText>{label}</MockText>,
  Status: ({ value }: { value: string }) => <MockText>{value}</MockText>,
  named: () => [],
}));

it("renders server metrics and orders without using the demo store", async () => {
  mockGetDashboard.mockResolvedValue({
    orders: { byStatus: { ACCEPTED: 2 }, pendingAcceptance: 1, readyForPickup: 0 },
    sales: { paidOrders: 2, grossValue: "204.75" },
    pendingActions: { returnRequests: 1, inventoryAdjustmentRequests: 0, offersPendingReview: 0, offersRejected: 0 },
    inventory: { lowStock: 1, outOfStock: 0 },
    payouts: { awaitingPayoutCount: 0, activeHolds: { count: 0 }, lastPaidSettlement: null },
  });
  mockRead.mockResolvedValue({ data: [{ id: "order-id", orderNumber: "PL-1", currency: "INR", grandTotal: "204.75", status: "ACCEPTED" }] });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  const view = await render(<QueryClientProvider client={client}><LiveDashboard /></QueryClientProvider>);
  expect(await screen.findByText("204.75")).toBeTruthy();
  expect(await screen.findByText("PL-1")).toBeTruthy();
  expect(screen.getByText("Daily sales totals are not available from the dashboard API.")).toBeTruthy();
  await view.unmount();
  client.clear();
});
