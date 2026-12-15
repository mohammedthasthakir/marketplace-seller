import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Banknote, Boxes, ClipboardList, PackageCheck, Plus, RotateCcw, Tag as TagIcon, TriangleAlert } from "lucide-react-native";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { localDashboardAdapter } from "../../adapters/local/dashboard";
import { useMockStore } from "../../adapters/local/store";
import { ApiError } from "../../api/client";
import { orderPage, read } from "../../api/liveOperations";
import { getDashboard } from "../../api/sellerReads";
import { useAccess } from "../../auth";
import { Button, Copy, Disclosure, Facts, Panel, Rows, Select, Status, named } from "../../components/ui/demo";
import { formatInr } from "../../mocks/factories";
import { palette as p, typefaces as f } from "../../theme/tokens";
import { detail, route } from "../workspace/navigation";

export function BranchSelect() {
  const { activeBranchId, db, setActiveBranch } = useMockStore();
  return <Select label="Branch" options={[{ value: "", label: "All branches" }, ...named(db.branches)]} value={activeBranchId} change={setActiveBranch} />;
}

export function Dashboard() {
  const [days, setDays] = useState(30);
  const [dayFocus, setDayFocus] = useState<number>();
  const [selectedDay, setSelectedDay] = useState<string>();
  const { width } = useWindowDimensions();
  const { db, activeBranchId, preferences } = useMockStore();
  const data = localDashboardAdapter.getSummary(days);
  const money = (value: number) => preferences.currencyDisplay === "CODE" ? formatInr(value).replace("₹", "INR ") : formatInr(value);
  const metrics = [
    { label: "Total orders", value: data.totalOrders, hint: `${data.pendingAcceptance} awaiting acceptance`, icon: ClipboardList },
    { label: "Stock alerts", value: data.lowStock + data.outOfStock, hint: `${data.lowStock} low · ${data.outOfStock} out`, icon: Boxes },
    { label: "Pending returns", value: data.pendingReturns, hint: "Awaiting review", icon: RotateCcw },
    { label: "Ready for pickup", value: data.readyForPickup, hint: "Packed orders", icon: PackageCheck },
  ];
  const max = Math.max(1, ...data.salesChart.map((entry) => entry.sales));
  const highlighted = data.salesChart.find((row) => row.day === selectedDay) ?? data.salesChart[data.salesChart.length - 1];
  const adjustments = db.adjustmentRequests.filter((row) => row.status === "PENDING" && (!activeBranchId || row.branchId === activeBranchId));
  const rejected = db.offers.filter((row) => row.status === "REJECTED" && (!activeBranchId || row.branchIds.includes(activeBranchId)));
  return <>
    <View style={s.controls}><View style={s.branch}><BranchSelect /></View><View style={s.period} accessibilityRole="group" accessibilityLabel="Reporting period">{[7, 30, 90, 365].map((count) => <Pressable key={count} accessibilityRole="button" accessibilityLabel={`${count} days`} accessibilityState={{ selected: days === count }} onFocus={() => setDayFocus(count)} onBlur={() => setDayFocus(undefined)} onPress={() => setDays(count)} style={[s.periodButton, days === count && s.periodActive, dayFocus === count && s.focus]}><Text style={[s.label, days === count && s.periodLabelActive]}>{count}d</Text></Pressable>)}</View><Button primary label="Add product" href="/record/catalogue/new" icon={Plus} /></View>
    <View style={[s.salesHero, width >= 600 && s.salesHeroWide]}>
      <View style={s.salesLead}><View style={s.heroLabel}><Banknote size={19} color="#A9F0DF" /><Text style={s.heroKicker}>PAID SALES</Text></View><Text style={s.salesValue}>{money(data.totalSales)}</Text><Text style={s.heroCopy}>{data.paidOrdersCount} paid orders · Last {days} days</Text></View>
      {data.salesChart.length > 1 ? <View style={[s.spark, width >= 600 && s.sparkWide]}><Sparkline amounts={data.salesChart.map((row) => row.sales)} /></View> : null}
    </View>
    <View style={s.grid}>{metrics.map(({ label, value, hint, icon: Icon }) => <View key={label} style={[s.metric, width < 620 && s.metricNarrow]}><View style={s.metricTop}><View style={s.icon}><Icon size={17} color={p.blue} /></View><Text style={s.label}>{label}</Text></View><Text style={s.value}>{value}</Text><Copy>{hint}</Copy></View>)}</View>
    {preferences.lowStockBanner && data.outOfStock > 0 ? <View style={s.alert}><View style={s.alertCopy}><TriangleAlert size={18} color="#794701" /><Copy>{data.outOfStock} stock records need replenishment.</Copy></View><Button label="Review inventory" href="/inventory" /></View> : null}
    <View style={s.grid}>
      <View style={[s.split, s.chartPanel]}><Panel title="Sales trend" caption="Latest trading days">
        {highlighted ? <><View style={s.barLabel}><Text style={s.value}>{money(highlighted.sales)}</Text><Copy>{highlighted.day.slice(5)} · {highlighted.count} paid</Copy></View>
          <View style={s.columns}>{data.salesChart.map((row) => <SalesColumn key={row.day} day={row.day} value={money(row.sales)} ratio={row.sales / max} active={highlighted.day === row.day} select={() => setSelectedDay(row.day)} />)}</View>
          <Disclosure label="View daily totals"><Rows rows={data.salesChart.map((row) => ({ id: row.day, title: row.day, value: money(row.sales), sub: `${row.count} paid orders` }))} /></Disclosure>
        </> : <Copy>No paid sales in this period.</Copy>}
      </Panel></View>
      <View style={s.split}><Panel title="Needs attention">
        <Rows rows={[
          { id: "orders", title: "Awaiting acceptance", value: String(data.pendingAcceptance), icon: ClipboardList },
          { id: "returns", title: "Pending returns", value: String(data.pendingReturns), icon: RotateCcw },
          { id: "inventory", title: "Pending stock adjustments", value: String(adjustments.length), icon: Boxes },
          { id: "offers", title: "Offers in review", value: String(data.pendingOffersCount), sub: `${rejected.length} rejected`, icon: TagIcon },
        ]} href={(id) => route(id as "orders" | "returns" | "inventory" | "offers")} />
      </Panel></View>
    </View>
    <Panel title="Recent orders" action={<Button label="View all orders" href="/orders" icon={ArrowUpRight} />}><Rows rows={data.recentOrders.map((row) => ({ id: row.id, title: row.orderNumber, sub: `${row.customerWorkshop} · ${row.createdAt.slice(0, 10)}`, value: money(row.grandTotal), status: row.status, icon: ClipboardList }))} href={(id) => detail("orders", id)} /></Panel>
    <View style={s.grid}><View style={s.split}><Panel title="Orders by status">{Object.entries(data.byStatus).length ? Object.entries(data.byStatus).map(([status, count]) => <View style={s.statusLine} key={status}><View style={s.barLabel}><Status value={status} /><Text style={s.label}>{count}</Text></View><View style={s.track}><View style={[s.bar, { width: `${count / data.totalOrders * 100}%` }]} /></View></View>) : <Copy>No orders in this period.</Copy>}</Panel></View>
      <View style={s.split}><Panel title="Settlements" action={<Button label="View settlements" href="/settlements" icon={ArrowUpRight} />}><Facts items={[{ label: "Simulated paid", value: money(data.paidSettlementTotal) }, { label: "Pending", value: data.pendingSettlementCount }, { label: `${data.activeHoldsCount} active holds`, value: money(data.activeHoldsAmount) }]} /></Panel></View></View>
  </>;
}

export function LiveDashboard() {
  const [days, setDays] = useState(30);
  const [focused, setFocused] = useState<number>();
  const { width } = useWindowDimensions();
  const sellerId = useAccess((state) => state.sellerId);
  const dashboard = useQuery({ queryKey: ["seller", sellerId, "dashboard", days], enabled: Boolean(sellerId),
    queryFn: ({ signal }) => getDashboard(days, signal) });
  const orders = useQuery({ queryKey: ["seller", sellerId, "orders", "recent"], enabled: Boolean(sellerId),
    queryFn: ({ signal }) => read("/seller/orders", orderPage, signal, { page: 1, limit: 5 }) });
  if (!sellerId) return null;
  const data = dashboard.data;
  const orderCount = data ? Object.values(data.orders.byStatus).reduce((sum, count) => sum + count, 0) : 0;
  const errorMessage = (error: unknown) => error instanceof ApiError
    ? `${error.message}${error.requestId ? ` Request ID: ${error.requestId}` : ""}`
    : "Unable to load seller data.";
  return <>
    <View style={s.controls}>
      <View style={s.branch}><Select label="Branch" options={[{ value: "", label: "All branches" }]} value="" change={() => {}} disabled />
        <Copy>Branch-specific dashboard totals are not available from the API.</Copy></View>
      <View style={s.period} accessibilityRole="group" accessibilityLabel="Reporting period">{[7, 30, 90, 365].map((count) =>
        <Pressable key={count} accessibilityRole="button" accessibilityLabel={`${count} days`} accessibilityState={{ selected: days === count }}
          onFocus={() => setFocused(count)} onBlur={() => setFocused(undefined)} onPress={() => setDays(count)}
          style={[s.periodButton, days === count && s.periodActive, focused === count && s.focus]}>
          <Text style={[s.label, days === count && s.periodLabelActive]}>{count}d</Text>
        </Pressable>)}</View>
      <Button primary label="Find a product" href="/catalogue" icon={Plus} />
    </View>
    {dashboard.isFetching && <ActivityIndicator accessibilityLabel="Loading seller metrics" color={p.blue} />}
    {dashboard.error && <Panel title="Could not load dashboard"><Copy>{errorMessage(dashboard.error)}</Copy><Button label="Retry" onPress={() => void dashboard.refetch()} /></Panel>}
    {data && <>
      <View style={[s.salesHero, width >= 600 && s.salesHeroWide]}>
        <View style={s.salesLead}><View style={s.heroLabel}><Banknote size={19} color="#A9F0DF" /><Text style={s.heroKicker}>PAID SALES</Text></View>
          <Text style={s.salesValue}>{data.sales.grossValue ?? "Not returned"}</Text><Text style={s.heroCopy}>{data.sales.paidOrders} paid orders · Last {days} days</Text></View>
      </View>
      <View style={s.grid}>{[
        { label: "Total orders", value: orderCount, hint: `${data.orders.pendingAcceptance} awaiting acceptance`, icon: ClipboardList },
        { label: "Stock alerts", value: data.inventory.lowStock + data.inventory.outOfStock, hint: `${data.inventory.lowStock} low · ${data.inventory.outOfStock} out`, icon: Boxes },
        { label: "Pending returns", value: data.pendingActions.returnRequests, hint: "Awaiting review", icon: RotateCcw },
        { label: "Ready for pickup", value: data.orders.readyForPickup, hint: "Packed orders", icon: PackageCheck },
      ].map(({ label, value, hint, icon: Icon }) => <View key={label} style={[s.metric, width < 620 && s.metricNarrow]}>
        <View style={s.metricTop}><View style={s.icon}><Icon size={17} color={p.blue} /></View><Text style={s.label}>{label}</Text></View>
        <Text style={s.value}>{value}</Text><Copy>{hint}</Copy></View>)}</View>
      {data.inventory.outOfStock > 0 && <View style={s.alert}><View style={s.alertCopy}><TriangleAlert size={18} color="#794701" />
        <Copy>{data.inventory.outOfStock} stock records need replenishment.</Copy></View><Button label="Review inventory" href="/inventory" /></View>}
      <View style={s.grid}><View style={[s.split, s.chartPanel]}><Panel title="Sales trend" caption="Latest trading days">
        <Copy>Daily sales totals are not available from the dashboard API.</Copy>
      </Panel></View><View style={s.split}><Panel title="Needs attention"><Rows rows={[
        { id: "orders", title: "Awaiting acceptance", value: String(data.orders.pendingAcceptance), icon: ClipboardList },
        { id: "returns", title: "Pending returns", value: String(data.pendingActions.returnRequests), icon: RotateCcw },
        { id: "inventory", title: "Pending stock adjustments", value: String(data.pendingActions.inventoryAdjustmentRequests), icon: Boxes },
        { id: "offers", title: "Offers in review", value: String(data.pendingActions.offersPendingReview), sub: `${data.pendingActions.offersRejected} rejected`, icon: TagIcon },
      ]} href={(id) => route(id as "orders" | "returns" | "inventory" | "offers")} /></Panel></View></View>
      <View style={s.grid}><View style={s.split}><Panel title="Orders by status">{orderCount ? Object.entries(data.orders.byStatus).map(([status, count]) =>
        <View style={s.statusLine} key={status}><View style={s.barLabel}><Status value={status} /><Text style={s.label}>{count}</Text></View>
          <View style={s.track}><View style={[s.bar, { width: `${count / orderCount * 100}%` }]} /></View></View>) : <Copy>No orders returned.</Copy>}</Panel></View>
        <View style={s.split}><Panel title="Settlements" action={<Button label="View settlements" href="/settlements" icon={ArrowUpRight} />}>
          <Facts items={[{ label: "Awaiting payout", value: data.payouts.awaitingPayoutCount },
            { label: "Active holds", value: data.payouts.activeHolds.count },
            { label: "Last paid settlement", value: data.payouts.lastPaidSettlement ? `${data.payouts.lastPaidSettlement.currency} ${data.payouts.lastPaidSettlement.netAmount}` : "None returned" }]} />
        </Panel></View></View>
    </>}
    <Panel title="Recent orders" action={<Button label="View all orders" href="/orders" icon={ArrowUpRight} />}>
      {orders.isFetching && <ActivityIndicator accessibilityLabel="Loading recent orders" color={p.blue} />}
      {orders.error && <><Copy>{errorMessage(orders.error)}</Copy><Button label="Retry orders" onPress={() => void orders.refetch()} /></>}
      {orders.data && <Rows rows={orders.data.data.map((row) => ({ id: row.id, title: row.orderNumber, value: `${row.currency} ${row.grandTotal}`, status: row.status, icon: ClipboardList }))} href={(id) => detail("orders", id)} empty={{ title: "No recent orders", body: "No seller orders were returned." }} />}
    </Panel>
  </>;
}
function SalesColumn({ day, value, ratio, active, select }: { day: string; value: string; ratio: number; active: boolean; select: () => void }) {
  const [focused, setFocused] = useState(false);
  return <Pressable accessibilityRole="button" accessibilityLabel={`${day}: ${value}`} accessibilityState={{ selected: active }} onPress={select} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} style={[s.column, focused && s.focus]}>
    <View style={[s.columnBar, { height: Math.max(4, ratio * 86) }, active && s.columnActive]} /><Text style={s.axis}>{day.slice(-2)}</Text>
  </Pressable>;
}
function Sparkline({ amounts }: { amounts: number[] }) {
  const max = Math.max(1, ...amounts);
  const points = amounts.map((value, index) => [8 + index * 264 / (amounts.length - 1), 79 - value / max * 64]);
  const line = points.map(([x, y], index) => `${index ? "L" : "M"} ${x} ${y}`).join(" ");
  return <Svg width="100%" height={103} viewBox="0 0 280 86" preserveAspectRatio="none">
    <Defs><LinearGradient id="sales-fill" x1="0" x2="0" y1="0" y2="1"><Stop offset="0" stopColor="#68D8C7" stopOpacity={0.44} /><Stop offset="1" stopColor="#68D8C7" stopOpacity={0.05} /></LinearGradient></Defs>
    <Path d="M 8 28 H 272 M 8 55 H 272 M 8 82 H 272" fill="none" stroke="#355771" strokeWidth={1} />
    <Path d={`${line} L 272 85 L 8 85 Z`} fill="url(#sales-fill)" />
    <Path d={line} fill="none" stroke="#A9F0DF" strokeWidth={2.5} strokeLinejoin="round" />
    {points.map(([x, y]) => <Circle key={x} cx={x} cy={y} r={3} fill="#A9F0DF" />)}
  </Svg>;
}
const s = StyleSheet.create({
  controls: { flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", alignItems: "flex-end", gap: 10 }, branch: { flexBasis: 240, flexGrow: 1, minWidth: 0 },
  period: { flexDirection: "row", backgroundColor: "#E8EEF4", borderRadius: 10, padding: 3, gap: 2, flexGrow: 1, maxWidth: 305 }, periodButton: { flex: 1, minWidth: 48, alignItems: "center", justifyContent: "center", minHeight: 44, paddingHorizontal: 5, borderRadius: 8 }, periodActive: { backgroundColor: p.surface }, periodLabelActive: { color: p.blue },
  focus: { outlineWidth: 2, outlineColor: p.focus, outlineStyle: "solid" },
  salesHero: { backgroundColor: p.navyDeep, padding: 22, borderRadius: 22, gap: 14 }, salesHeroWide: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 28, paddingVertical: 23 }, salesLead: { flexShrink: 1, gap: 5 }, heroLabel: { flexDirection: "row", gap: 8, alignItems: "center" }, heroKicker: { fontSize: 14, letterSpacing: 1.15, color: "#A9F0DF", fontFamily: f.semibold }, salesValue: { fontSize: 38, lineHeight: 46, letterSpacing: -1, fontFamily: f.bold, fontVariant: ["tabular-nums"], color: p.surface }, heroCopy: { color: "#D9E6F0", fontFamily: f.regular, fontSize: 14 }, spark: { minWidth: 0 }, sparkWide: { flexBasis: "49%" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10, alignItems: "flex-start" }, metric: { alignSelf: "stretch", flexGrow: 1, flexBasis: 127, minWidth: 0, padding: 13, gap: 6, borderWidth: 1, borderColor: p.border, borderRadius: 13, backgroundColor: p.surface },
  metricNarrow: { flexBasis: "46%" }, metricTop: { flexDirection: "row", alignItems: "center", gap: 7 },
  icon: { padding: 6, borderRadius: 7, backgroundColor: p.blueSoft }, label: { color: p.ink, fontFamily: f.semibold, fontSize: 14, flexShrink: 1 },
  value: { color: p.navyDeep, fontFamily: f.bold, fontSize: 24, letterSpacing: -0.6, fontVariant: ["tabular-nums"] }, split: { flexGrow: 1, flexBasis: 290, minWidth: 0 }, chartPanel: { flexGrow: 1.4 },
  track: { height: 7, borderRadius: 8, backgroundColor: p.canvas, overflow: "hidden" }, bar: { height: 7, backgroundColor: p.blue, borderRadius: 8 },
  columns: { flexDirection: "row", gap: 3, paddingTop: 3, borderBottomWidth: 1, borderColor: p.border }, column: { flex: 1, minWidth: 0, height: 115, justifyContent: "flex-end", alignItems: "center", gap: 5, borderRadius: 6 }, columnBar: { width: "76%", maxWidth: 34, borderTopLeftRadius: 7, borderTopRightRadius: 7, backgroundColor: "#A9C5F1" }, columnActive: { backgroundColor: p.blue }, axis: { fontFamily: f.semibold, fontSize: 12, color: p.secondary, paddingBottom: 4 }, statusLine: { gap: 6 },
  barLabel: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  alert: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 9, backgroundColor: p.warningSurface, padding: 10, borderRadius: 10 }, alertCopy: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1 },
});
