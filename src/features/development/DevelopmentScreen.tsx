import { router, useLocalSearchParams, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Image, StyleSheet, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { z } from "zod";
import { adapterFor } from "../../adapters/adapter-registry";
import { development, sampleSettlements, useDevelopmentData } from "../../adapters/local/development";
import { Action, Notice, Shell } from "../../screens/Entry";
import { Button, Card, Chip, Copy, Frame, Nav } from "../../screens/operations/Workspace";
import { modules, type Area } from "../../screens/operations/modules";
import { DevelopmentForm } from "./DevelopmentForm";

const areas = ["dashboard", "catalogue", "inventory", "orders", "branches", "support", "notifications", "settlements", "profile", "more"] as const satisfies readonly Area[];
type Section = typeof areas[number];
const link = (area: Section, params?: Record<string, string>): Href => ({ pathname: "/development/[area]", params: { area, ...params } });
const money = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(amount);
const date = (value: string) => new Date(value).toLocaleString();
const labels = { new: "Awaiting acceptance", accepted: "Accepted", processing: "Processing", packed: "Packed", ready_for_pickup: "Ready for pickup",
  picked_up: "Picked up", completed: "Completed", rejected: "Rejected", cancelled: "Cancelled" } as const;

export function DevelopmentScreen() {
  const params = useLocalSearchParams();
  const area = areas.find((key) => key === params.area);
  if (adapterFor("development") !== "local" || !area) return <Shell title="Development workspace unavailable" intro="This link does not grant access to a seller account.">
    <Action label="Return to welcome" onPress={() => router.replace("/")} />
  </Shell>;
  const id = typeof params.id === "string" ? params.id : undefined;
  return <DevelopmentWorkspace key={`${area}:${id}:${params.edit}`} area={area} id={id} edit={params.edit === "true"} />;
}
function DevelopmentWorkspace({ area, id, edit }: { area: Section; id?: string; edit: boolean }) {
  const [phase, setPhase] = useState<"loading" | "loaded" | "error">("loading");
  function load() { setPhase("loading"); void development.load().then(() => setPhase("loaded"), () => setPhase("error")); }
  useEffect(load, []);
  return <Frame area={area} title={area === "catalogue" ? "Product workshop" : modules[area].title}
    subtitle="Practice with fictional seller records. Changes stay on this device and never reach Partlane."
    parent={id ? link(area) : undefined} blocked={false} developmentAreas={areas}>
    {phase === "loading" && <ActivityIndicator accessibilityLabel="Loading development workspace" color="#1157bf" />}
    {phase === "error" && <Card title="Local data unavailable"><Notice text="Could not load device storage." error /><Button label="Retry" action={load} /></Card>}
    {phase === "loaded" && <Content area={area} id={id} edit={edit} />}
  </Frame>;
}
function Content({ area, id, edit }: { area: Section; id?: string; edit: boolean }) {
  switch (area) {
    case "dashboard": return <Dashboard />;
    case "catalogue": return <Products id={id} edit={edit} />;
    case "inventory": return <Inventory id={id} />;
    case "orders": return <Orders id={id} />;
    case "support": return <Support id={id} />;
    case "notifications": return <Inbox />;
    case "branches": return <Branches />;
    case "settlements": return <Settlements id={id} />;
    case "profile": return <Profile />;
    case "more": return <Card title="Development tools">{areas.filter((item) => item !== "more").map((item) =>
      <Nav key={item} to={link(item)} label={modules[item].title} light />)}</Card>;
  }
}
function BranchFilter() {
  const branches = useDevelopmentData((state) => state.branches);
  const selected = useDevelopmentData((state) => state.branch);
  return <Card title="Active branch"><View accessibilityRole="radiogroup" style={styles.row}>
    <Chip active={!selected} label="All branches" onPress={() => development.selectBranch("")} />
    {branches.map((row) => <Chip key={row.id} label={row.name} active={selected === row.id} onPress={() => development.selectBranch(row.id)} />)}
  </View></Card>;
}
function Dashboard() {
  const data = useDevelopmentData();
  const [days, setDays] = useState(7);
  const floor = Date.now() - days * 86400000;
  const orders = data.orders.filter((row) => Date.parse(row.placedAt) >= floor && (!data.branch || row.branchId === data.branch));
  const paid = orders.filter((row) => row.paymentStatus === "paid" && !["rejected", "cancelled"].includes(row.status));
  const inventory = data.inventory.filter((row) => !data.branch || row.branchId === data.branch);
  const metrics = [
    ["Paid sales · sample", money(paid.reduce((total, row) => total + row.amount, 0))], ["Paid orders", String(paid.length)],
    ["Awaiting acceptance", String(orders.filter((row) => row.status === "new").length)], ["Ready for pickup", String(orders.filter((row) => row.status === "ready_for_pickup").length)],
    ["Low stock", String(inventory.filter((row) => row.available - row.reserved > 0 && row.available - row.reserved <= row.lowStockThreshold).length)],
    ["Out of stock", String(inventory.filter((row) => row.available <= row.reserved).length)],
  ];
  return <>
    <BranchFilter />
    <Card title="Reporting period"><View style={styles.row} accessibilityRole="radiogroup">{[7, 30, 90].map((period) =>
      <Chip key={period} label={`${period} days`} active={period === days} onPress={() => setDays(period)} />)}</View></Card>
    <View style={styles.row}>{metrics.map(([label, value]) => <View key={label} style={styles.metric}><Copy>{label}</Copy><Text style={styles.metricValue}>{value}</Text></View>)}</View>
    <Card title="Paid sales by day"><Trend rows={paid} /></Card>
    <Card title="Recent orders">{orders.length ? orders.map((row) => <Nav key={row.id} to={link("orders", { id: row.id })}
      label={`${row.id} · ${labels[row.status]} · ${money(row.amount)}`} light />) : <Copy>No orders for these filters.</Copy>}</Card>
    <Card title="Quick actions"><View style={styles.row}>
      <Nav label="Create product draft" to={link("catalogue", { id: "new" })} light />
      <Nav label="Review stock" to={link("inventory")} light />
      <Nav label="Open support drafts" to={link("support")} light />
    </View></Card>
  </>;
}
function Trend({ rows }: { rows: { placedAt: string; amount: number }[] }) {
  const byDay = new Map<string, number>();
  rows.forEach((row) => { const key = row.placedAt.slice(0, 10); byDay.set(key, (byDay.get(key) ?? 0) + row.amount); });
  const totals = [...byDay].sort(([a], [b]) => a.localeCompare(b));
  const max = Math.max(1, ...totals.map(([, amount]) => amount));
  return totals.length ? totals.map(([day, amount]) => <View key={day} style={styles.chartRow}>
    <Copy>{day}</Copy><View style={styles.track}><View style={[styles.bar, { width: `${amount / max * 100}%` }]} /></View><Copy>{money(amount)}</Copy>
  </View>) : <Copy>No paid sales in the selected period.</Copy>;
}
function Products({ id, edit }: { id?: string; edit: boolean }) {
  const products = useDevelopmentData((state) => state.products);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [brand, setBrand] = useState("");
  const row = products.find((item) => item.id === id);
  if (id === "new" || (row && edit)) return <ProductEditor item={row} />;
  if (id) return row ? <Card title={row.name}>
    {row.image && <ProductImage uri={row.image} />}
    <Copy>{row.brand} · {row.category} · {row.condition} · SKU {row.sku}</Copy>
    <Copy>{money(row.price)} · MRP {money(row.mrp)}</Copy>
    <Copy>{row.compatibility || "No vehicle fitment entered."}</Copy>
    <Copy>Development draft · Not submitted for catalogue moderation.</Copy>
    <Nav label="Edit local product" to={link("catalogue", { id: row.id, edit: "true" })} light />
  </Card> : <Missing />;
  const visible = products.filter((row) => (!category || row.category === category) && (!brand || row.brand === brand) &&
    `${row.name} ${row.sku}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <Card title="Find a product">
      <DevelopmentForm title="Search name or SKU" fields={[["search", "Name or SKU", query]]} save={({ search }) => setQuery(search)} localSave={false} />
      {query && <Button label={`Clear search: ${query}`} action={() => setQuery("")} />}
      {([["Category", category, setCategory, products.map((row) => row.category)], ["Brand", brand, setBrand, products.map((row) => row.brand)]] as const).map(([label, selected, select, values]) =>
        <View key={label} style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={label}>
          <Chip label={`All ${label.toLowerCase()} options`} active={!selected} onPress={() => select("")} />
          {[...new Set(values)].sort().map((value) => <Chip key={value} label={value} active={selected === value} onPress={() => select(value)} />)}
        </View>)}
      <Nav label="Create local product" to={link("catalogue", { id: "new" })} light />
    </Card>
    <Card title={`Products · ${visible.length}`}>{visible.length ? visible.map((item) => <Nav key={item.id} to={link("catalogue", { id: item.id })}
      label={`${item.name} · ${item.sku} · ${money(item.price)}`} light />) : <Copy>No products match these filters.</Copy>}</Card>
  </>;
}
function ProductImage({ uri }: { uri: string }) {
  const [failed, fail] = useState(false);
  return failed ? <Copy>Product image unavailable.</Copy> : <Image accessibilityLabel="Development product image" source={{ uri }} onError={() => fail(true)} style={styles.image} resizeMode="contain" />;
}
function ProductEditor({ item }: { item?: ReturnType<typeof useDevelopmentData.getState>["products"][number] }) {
  const [image, setImage] = useState(item?.image);
  const [error, setError] = useState("");
  async function choose() {
    setError("");
    try {
      const response = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], base64: true, quality: 0.4 });
      if (response.canceled) return;
      const value = response.assets[0]?.base64;
      if (!value || value.length > 400000) { setError("Choose a smaller image (up to 300 KB after processing)."); return; }
      const mime = response.assets[0].mimeType;
      setImage(`data:${mime === "image/png" ? mime : "image/jpeg"};base64,${value}`);
    } catch { setError("The image picker is unavailable."); }
  }
  return <DevelopmentForm title={item ? "Edit product draft" : "New product draft"}
    fields={[["name", "Product name", item?.name], ["sku", "SKU", item?.sku], ["brand", "Brand", item?.brand],
      ["category", "Category", item?.category], ["condition", "Condition (NEW, REFURBISHED, USED)", item?.condition ?? "NEW"],
      ["price", "Selling price (INR)", item ? String(item.price) : ""], ["mrp", "MRP (INR)", item ? String(item.mrp) : ""],
      ["compatibility", "Vehicle fitment and identifiers", item?.compatibility]]}
    save={(input) => {
      const number = (key: string) => /^\d+(\.\d{1,2})?$/.test(input[key].trim()) ? Number(input[key]) : NaN;
      const row = development.saveProduct({ ...input, condition: input.condition.trim().toUpperCase(), price: number("price"), mrp: number("mrp") }, item?.id, image);
      router.replace(link("catalogue", { id: row.id }));
    }}>
    <Button label="Choose product image" action={() => void choose()} />
    {image && <><ProductImage key={image.slice(-32)} uri={image} /><Button label="Remove image" action={() => setImage(undefined)} /></>}
    {error && <Notice text={error} error />}
  </DevelopmentForm>;
}
function Inventory({ id }: { id?: string }) {
  const state = useDevelopmentData();
  const [filter, setFilter] = useState<"all" | "low" | "out">("all");
  const stock = (row: typeof state.inventory[number]) => row.available - row.reserved;
  const name = (productId: string) => state.products.find((product) => product.id === productId)?.name ?? "Product unavailable";
  if (id) {
    const row = state.inventory.find((item) => item.id === id);
    if (!row) return <Missing />;
    const movements = state.movements.filter((item) => item.inventoryId === id);
    return <Card title={name(row.productId)}>
      <Copy>On hand {row.available} · Reserved {row.reserved} · Available {stock(row)}</Copy>
      <DevelopmentForm title="Record stock movement" fields={[["quantity", "Signed whole-unit change"], ["reason", "Reason"]]}
        save={({ quantity, reason }) => development.stock(id, /^-?\d+$/.test(quantity.trim()) ? Number(quantity) : NaN, reason)} />
      <Card title="Movement history">{movements.length ? movements.map((item) => <Copy key={item.id}>
        {date(item.at)} · {item.change > 0 ? "+" : ""}{item.change} · {item.reason}
      </Copy>) : <Copy>No local stock movements yet.</Copy>}</Card>
    </Card>;
  }
  const rows = state.inventory.filter((row) => (!state.branch || row.branchId === state.branch) &&
    (filter === "all" || (filter === "out" ? stock(row) === 0 : stock(row) > 0 && stock(row) <= row.lowStockThreshold)));
  return <><BranchFilter /><Card title="Inventory">
    <View accessibilityRole="radiogroup" style={styles.row}>{([["all", "All stock"], ["low", "Low stock"], ["out", "Out of stock"]] as const).map(([key, label]) =>
      <Chip key={key} label={label} active={key === filter} onPress={() => setFilter(key)} />)}</View>
    {rows.length ? rows.map((item) => <Nav key={item.id} to={link("inventory", { id: item.id })}
      label={`${name(item.productId)} · ${stock(item)} available · ${item.reserved} reserved`} light />) : <Copy>No stock records match these filters.</Copy>}
  </Card></>;
}
function Orders({ id }: { id?: string }) {
  const state = useDevelopmentData();
  const [status, select] = useState<keyof typeof labels>();
  const row = state.orders.find((order) => order.id === id);
  if (id && !row) return <Missing />;
  if (row) {
    const next = { new: ["accepted", "rejected"], accepted: ["processing"], processing: ["packed"], packed: ["ready_for_pickup"] } as const;
    const allowed = row.status in next ? next[row.status as keyof typeof next] : [];
    return <Card title={row.id}><Copy>{labels[row.status]} · {row.area} · {money(row.amount)}</Copy>
      {row.lines.map((item) => <Copy key={item.productId}>{item.name} · {item.quantity} units · {money(item.unitPrice)}</Copy>)}
      {allowed.map((key) => <DevelopmentForm key={key} title={`Record: ${labels[key]}`} fields={[]} save={() => development.transition(row.id, key)} />)}
      <Card title="Order timeline">{row.timeline.map((event, i) => <Copy key={i}>{event.at} · {event.note}</Copy>)}</Card>
    </Card>;
  }
  const rows = state.orders.filter((order) => (!state.branch || state.branch === order.branchId) && (!status || status === order.status));
  return <><BranchFilter /><Card title="Order queue">
    <View accessibilityRole="radiogroup" style={styles.row}><Chip label="All statuses" active={!status} onPress={() => select(undefined)} />
      {([...new Set(state.orders.map((row) => row.status))]).map((item) => <Chip key={item} label={labels[item]} active={status === item} onPress={() => select(item)} />)}</View>
    {rows.length ? rows.map((item) => <Nav key={item.id} to={link("orders", { id: item.id })} label={`${item.id} · ${labels[item.status]} · ${money(item.amount)}`} light />) : <Copy>No orders match these filters.</Copy>}
  </Card></>;
}
function Support({ id }: { id?: string }) {
  const drafts = useDevelopmentData((state) => state.drafts);
  const draft = drafts.find((row) => row.id === id);
  if (id && !draft) return <Missing />;
  if (draft) return <Card title={draft.subject}><Copy>{draft.category} · Local draft · Not delivered to support</Copy>
    {draft.messages.map((message, i) => <Copy key={i}>{date(message.at)} · {message.text}</Copy>)}
    <DevelopmentForm title="Add a draft reply" fields={[["message", "Reply"]]} save={({ message }) => development.addDraftMessage(draft.id, message)} />
  </Card>;
  return <Card title="Support drafts"><Copy>Draft conversations stay on this device. Use the signed-in support area to contact Partlane.</Copy>
    {drafts.length ? drafts.map((row) => <Nav key={row.id} to={link("support", { id: row.id })} label={row.subject} light />) : <Copy>No saved drafts.</Copy>}
    <DevelopmentForm title="Create support draft" fields={[["category", "Category (Catalogue, Orders, Account, Other)", "Other"], ["subject", "Subject"], ["message", "Message"]]}
      save={(input) => router.push(link("support", { id: development.saveDraft(input).id }))} />
  </Card>;
}
function Inbox() {
  const rows = useDevelopmentData((state) => state.notifications);
  const unread = rows.filter((row) => !row.read).length;
  return <Card title={`Sample inbox · ${unread} unread`}>
    {unread > 0 && <Button label="Mark all as read" action={() => development.markRead()} />}
    {rows.map((row) => <Card key={row.id} title={row.title}><Copy>{row.message}</Copy>
      {!row.read && <Button label="Mark notification read" action={() => development.markRead(row.id)} />}</Card>)}
  </Card>;
}
function Branches() {
  const branches = useDevelopmentData((state) => state.branches);
  return <><BranchFilter />{branches.map((row) => <Card key={row.id} title={row.name}><Copy>{row.address} · {row.code}</Copy>
    <Copy>{row.enabled ? "Active" : "Inactive"} · {row.acceptingOrders ? "Accepting orders" : "Not accepting orders"}</Copy>
  </Card>)}</>;
}
function Settlements({ id }: { id?: string }) {
  const record = sampleSettlements.find((item) => item.id === id);
  if (id) return record ? <Card title={record.id}><Copy>Fictional example · {record.status}</Copy><Copy>Gross {money(record.gross)} · Net {money(record.net)}</Copy>
    <Copy>Commission {money(record.commission)} · Tax {money(record.tax)} · Adjustments {money(record.adjustments)}</Copy></Card> : <Missing />;
  return <Card title="Fictional settlement examples"><Copy>These examples are not payable and do not represent any seller’s finances.</Copy>
    {sampleSettlements.map((item) => <Nav key={item.id} to={link("settlements", { id: item.id })} label={`${item.id} · ${item.status}`} light />)}
  </Card>;
}
function Profile() {
  const { displayName, emailAlerts } = useDevelopmentData();
  return <Card title={displayName}><Copy>No credentials, real identity, or notification destinations are stored here.</Copy>
    <DevelopmentForm key={displayName} title="Edit sample display name" fields={[["name", "Display name", displayName]]}
      save={({ name }) => development.setProfile(z.string().trim().min(2).parse(name))} />
    <Button label={`Sample email setting: ${emailAlerts ? "on" : "off"}`} action={() => development.setEmail(!emailAlerts)} />
  </Card>;
}
function Missing() { return <Card title="Record not found"><Copy>This link does not match a record in this development workspace.</Copy></Card>; }
const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  metric: { minWidth: 136, flexGrow: 1, flexBasis: 168, backgroundColor: "#fff", borderWidth: 1, borderColor: "#dbe5ef", borderRadius: 14, padding: 16, gap: 6 },
  metricValue: { color: "#092f62", fontFamily: "Inter_800ExtraBold", fontSize: 26 },
  chartRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  track: { flex: 1, minWidth: 52, height: 12, borderRadius: 6, overflow: "hidden", backgroundColor: "#e3efff" },
  bar: { height: 12, backgroundColor: "#1157bf", borderRadius: 6 },
  image: { width: "100%", aspectRatio: 2, maxHeight: 280, backgroundColor: "#f4f7fb", borderRadius: 12 },
});
