import { useState } from "react";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Boxes, MapPin, Plus, Search, SlidersHorizontal, Tag, UserRound } from "lucide-react-native";
import { branchFormSchema, holidaySchema, localBranchesAdapter } from "../../adapters/local/branches";
import { inventorySettingsSchema, localInventoryAdapter, stockAdjustmentSchema } from "../../adapters/local/inventory";
import { localOffersAdapter, offerFormSchema } from "../../adapters/local/offers";
import { localProductsAdapter, productFormSchema } from "../../adapters/local/products";
import { useMockStore } from "../../adapters/local/store";
import { inviteStaffSchema, localTeamAdapter } from "../../adapters/local/team";
import { Actions, Button, Confirm, Copy, Disclosure, Facts, FieldCell, FieldGrid, Form, Input, Panel, Rows, Select, Status, field, human, multi, named, num, number, opts, useFeedback, type Option, type Values } from "../../components/ui/demo";
import { PartThumbnail } from "../../components/ui/illustrations";
import { formatInr, formatShortDate, type OperatingHourEntry } from "../../mocks/factories";
import { palette as p, typefaces as f } from "../../theme/tokens";
import { BranchSelect } from "../dashboard/Dashboard";
import { create, detail, route } from "./navigation";

const all = (label: string, choices: Option[]) => [{ value: "", label }, ...choices];
const conditions = opts(["NEW", "REFURBISHED", "USED"]);
const today = () => new Date().toISOString().slice(0, 10);

export function Catalogue({ id }: { id?: string }) {
  const { db } = useMockStore();
  const { width } = useWindowDimensions();
  const [search, setSearch] = useState("");
  const [categoryId, setCategory] = useState("");
  const [brandId, setBrand] = useState("");
  const [businessLineCode, setLine] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [sort, setSort] = useState("");
  const [edit, setEdit] = useState(false);
  const lines = db.businessLines.map((row) => ({ value: row.code, label: row.name }));
  const row = db.products.find((item) => item.id === id);
  if (id === "new" || (row && edit)) return <Panel title={row ? "Edit product" : "New product draft"}>
    <ProductForm id={row?.id} onUpdated={() => setEdit(false)} /><Actions><Button label="Cancel" onPress={() => row ? setEdit(false) : router.replace(route("catalogue"))} /></Actions>
  </Panel>;
  if (row) {
    const item = localProductsAdapter.getById(row.id);
    return <><Panel title={row.name} action={<Status value={row.status} />}><View style={styles.productLead}><PartThumbnail uri={row.imageUri} category={item.category?.code} large /><View style={styles.productInfo}><Copy>{item.brand?.name} · {row.sku}</Copy><Facts items={[{ label: "Selling price", value: formatInr(row.price) }, { label: "MRP", value: formatInr(row.mrp) }]} /><Copy>{row.compatibility}</Copy></View></View>
      <Actions><Button label="Edit product" primary onPress={() => setEdit(true)} /><Button label="Create offer" href={{ pathname: "/offers/create", params: { productId: row.id } }} /></Actions>
      <Disclosure label="Specifications"><Copy>{row.description}</Copy><Facts items={[{ label: "OEM part number", value: row.oemPartNumber }, { label: "Category", value: item.category?.name ?? "—" }, { label: "Condition", value: human(row.condition) }, { label: "HSN / GST", value: `${row.hsnCode} / ${row.gstPercent}%` }]} /></Disclosure>
      {row.status === "DRAFT" ? <Confirm label="Delete draft" message={`Delete ${row.sku} from this demo catalogue?`} action={() => { localProductsAdapter.deleteDraft(row.id); router.replace("/catalogue"); }} /> : null}
    </Panel><Panel title="Branch stock"><Rows rows={item.stockRows.map((entry) => ({ id: entry.id, title: db.branches.find((branch) => branch.id === entry.branchId)?.name ?? entry.branchId, sub: `${entry.quantityOnHand} on hand · ${entry.quantityReserved} reserved` }))} href={(key) => detail("inventory", key)} /></Panel></>;
  }
  if (id) return <Missing />;
  const rows = localProductsAdapter.list({ search, categoryId, brandId, businessLineCode });
  if (sort === "price") rows.sort((a, b) => a.price - b.price);
  if (sort === "stock") rows.sort((a, b) => b.totalAvailable - a.totalAvailable);
  const filterCount = [categoryId, brandId, businessLineCode].filter(Boolean).length;
  return <><Panel title="Browse categories">
    <ScrollView horizontal contentContainerStyle={styles.categories}>{db.categories.map((category) => <CategoryTile key={category.id} name={category.name} code={category.code} active={categoryId === category.id} select={() => setCategory(categoryId === category.id ? "" : category.id)} />)}</ScrollView>
  </Panel><Panel title={`${rows.length} products`} action={<Button primary label="Create product" href={create("catalogue")} icon={Plus} />}>
    <FieldGrid><FieldCell><Input label="Search products" placeholder="Name, SKU or fitment" value={search} onChangeText={setSearch} icon={Search} /></FieldCell><FieldCell><Select label="Sort by" options={[{ value: "", label: "Default order" }, { value: "price", label: "Price: low to high" }, { value: "stock", label: "Most available stock" }]} value={sort} change={setSort} /></FieldCell></FieldGrid>
    {width < 760 || filterCount > 0 ? <Actions>{width < 760 ? <Button label={showFilters ? "Hide filters" : `Filters${filterCount ? ` (${filterCount})` : ""}`} expanded={showFilters} icon={SlidersHorizontal} onPress={() => setShowFilters(!showFilters)} /> : null}{filterCount ? <Button label="Clear filters" onPress={() => { setCategory(""); setBrand(""); setLine(""); }} /> : null}</Actions> : null}
    {showFilters || width >= 760 ? <FieldGrid>
      <FieldCell><Select label="Category" options={all("All categories", named(db.categories))} value={categoryId} change={setCategory} /></FieldCell>
      <FieldCell><Select label="Brand" options={all("All brands", named(db.brands))} value={brandId} change={setBrand} /></FieldCell>
      <FieldCell><Select label="Business line" options={all("All business lines", lines)} value={businessLineCode} change={setLine} /></FieldCell>
    </FieldGrid> : null}
    <Rows key={`${search}:${categoryId}:${brandId}:${businessLineCode}:${sort}`} rows={rows.map((item) => ({ id: item.id, title: item.name, sub: `${item.sku} · ${item.totalAvailable} available`, status: item.status, value: formatInr(item.price), thumbnail: <PartThumbnail uri={item.imageUri} category={db.categories.find((category) => category.id === item.categoryId)?.code} /> }))} href={(key) => detail("catalogue", key)} />
  </Panel></>;
}
function CategoryTile({ name, code, active, select }: { name: string; code: string; active: boolean; select: () => void }) {
  const [focus, setFocus] = useState(false);
  return <Pressable accessibilityRole="button" accessibilityLabel={name} accessibilityState={{ selected: active }} onPress={select} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} style={[styles.category, active && styles.categoryActive, focus && styles.focus]}><PartThumbnail category={code} /><Text numberOfLines={2} style={styles.categoryName}>{name}</Text></Pressable>;
}
function ProductForm({ id, onUpdated }: { id?: string; onUpdated: () => void }) {
  const { db } = useMockStore();
  const item = db.products.find((row) => row.id === id);
  const [imageUri, setImage] = useState(item?.imageUri);
  const { run, busy, feedback } = useFeedback();
  const sections = [
    { group: "Product identity", fields: [field("name", "Product name"), field("sku", "SKU"), field("oemPartNumber", "OEM part number"), field("businessLineCode", "Business line", db.businessLines.map((line) => ({ value: line.code, label: line.name }))), field("categoryId", "Category", named(db.categories)), field("brandId", "Brand", named(db.brands)), field("condition", "Condition", conditions)] },
    { group: "Price and tax", fields: [num("price", "Selling price (INR)"), num("mrp", "MRP (INR)"), field("hsnCode", "HSN code"), field("gstPercent", "GST rate", opts(["18", "28"]))] },
    { group: "Listing details", fields: [field("compatibility"), { ...field("description"), multiline: true }, field("status", "Catalogue status", opts(["DRAFT", "ACTIVE"])), ...(!id ? [num("openingStock", "Opening stock (units)")] : [])] },
  ];
  return <><Form fields={sections.flatMap(({ group, fields }) => fields.map((item) => ({ ...item, group })))}
      initial={item ?? { gstPercent: 18, condition: "NEW", status: "DRAFT", openingStock: 0 }} label={id ? "Save product" : "Create local product"} submit={(values) => {
        const input = productFormSchema.parse({ ...values, gstPercent: number(values.gstPercent), price: number(values.price), mrp: number(values.mrp), imageUri });
        if (id) { localProductsAdapter.update(id, input); onUpdated(); }
        else { const row = localProductsAdapter.create(input, number(values.openingStock)); router.replace(detail("catalogue", row.id)); }
      }}>
      <PartThumbnail uri={imageUri} category={db.categories.find((category) => category.id === item?.categoryId)?.code} large /><Actions><Button busy={busy} label="Choose product photo" onPress={() => void run(async () => {
        const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.45, base64: true });
        if (!result.canceled && result.assets[0]?.base64) {
          const image = result.assets[0];
          if ((image.base64?.length ?? 0) > 400_000) throw new Error("Choose a smaller demo image (about 300 KB or less).");
          setImage(`data:${image.mimeType ?? "image/jpeg"};base64,${image.base64}`);
        }
      }, "")} />{imageUri ? <Button label="Remove photo" onPress={() => setImage(undefined)} /> : null}</Actions>{feedback}
    </Form></>;
}

export function Offers({ id, productId }: { id?: string; productId?: string }) {
  const { db } = useMockStore();
  const [status, setStatus] = useState("");
  const [edit, setEdit] = useState(false);
  const { run, feedback } = useFeedback();
  const row = db.offers.find((entry) => entry.id === id);
  if (id === "new" || (row && edit)) return <Panel title={row ? "Edit offer" : "Create simulated offer"}>
    <Copy>Local draft only. Nothing is published.</Copy>
    <Form fields={[field("productId", "Product", named(db.products)), field("branchIds", "Applicable branches", named(db.branches), true), field("sellerSku", "Offer SKU"), field("titleOverride", "Display title (optional)"), field("condition", "Condition", conditions), num("compareAtPrice", "MRP (INR)"), num("discountPercent", "Discount (%)"), field("startDate", "Start date (YYYY-MM-DD)"), field("endDate", "End date (YYYY-MM-DD)"), num("returnWindowDays"), num("replacementWindowDays"), num("warrantyMonths")]}
      initial={row ?? { productId, condition: "NEW", discountPercent: 10, startDate: today(), endDate: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10), returnWindowDays: 7, replacementWindowDays: 7, warrantyMonths: 3 }}
      label={row ? "Save offer" : "Create offer draft"} submit={(values) => {
        const data = offerFormSchema.parse({ ...values, branchIds: multi(values.branchIds), compareAtPrice: number(values.compareAtPrice), discountPercent: number(values.discountPercent), returnWindowDays: number(values.returnWindowDays), replacementWindowDays: number(values.replacementWindowDays), warrantyMonths: number(values.warrantyMonths) });
        if (row) { localOffersAdapter.update(row.id, data); setEdit(false); } else router.replace(detail("offers", localOffersAdapter.create(data).id));
      }} />
    <Actions><Button label="Cancel" onPress={() => row ? setEdit(false) : router.replace("/offers")} /></Actions>
  </Panel>;
  if (row) {
    const { product, branches } = localOffersAdapter.getById(row.id);
    const actions = localOffersAdapter.actions(row.status);
    return <Panel title={row.titleOverride || product?.name || row.sellerSku} caption={row.sellerSku} action={<Status value={row.status} />}><Facts items={[{ label: "Offer price", value: formatInr(row.price) }, { label: "Discount", value: `${row.discountPercent}%` }, { label: "Compare at", value: formatInr(row.compareAtPrice) }]} /><Copy>{row.startDate} – {row.endDate} · {human(row.condition)}</Copy>
      <Actions>{row.status !== "ARCHIVED" ? <Button label="Edit offer" onPress={() => setEdit(true)} /> : null}{actions.filter((action) => action !== "ARCHIVE").map((action, index) => <Button key={action} primary={index === 0} label={action === "APPROVE" ? "Simulate approval" : action === "REJECT" ? "Simulate rejection" : human(action)} onPress={() => void run(() => localOffersAdapter.transition(row.id, action))} />)}</Actions>
      <Disclosure label="Branches and terms"><Copy>{branches.map(({ name }) => name).join(", ")}</Copy><Facts items={[{ label: "Return", value: `${row.returnWindowDays} days` }, { label: "Replacement", value: `${row.replacementWindowDays} days` }, { label: "Warranty", value: `${row.warrantyMonths} months` }]} /></Disclosure>
      {actions.includes("ARCHIVE") ? <Confirm label="Archive offer" message="Archive this simulated offer? It cannot be resumed." action={() => localOffersAdapter.transition(row.id, "ARCHIVE")} /> : null}{feedback}
    </Panel>;
  }
  if (id) return <Missing />;
  const offers = localOffersAdapter.list().filter((entry) => !status || entry.status === status);
  return <Panel title={`${offers.length} offers`} action={<Button label="Create offer" href={create("offers")} primary icon={Plus} />}>
    <FieldGrid><FieldCell><BranchSelect /></FieldCell><FieldCell><Select label="Offer status" value={status} change={setStatus} options={all("All statuses", opts(["DRAFT", "PENDING_REVIEW", "ACTIVE", "PAUSED", "REJECTED", "ARCHIVED"]))} /></FieldCell></FieldGrid>
    <Rows rows={offers.map((entry) => ({ id: entry.id, title: entry.titleOverride || entry.productName, sub: `${entry.sellerSku} · ${entry.discountPercent}% discount`, status: entry.status, value: formatInr(entry.price), icon: Tag }))} href={(key) => detail("offers", key)} />
  </Panel>;
}

export function Branches({ id }: { id?: string }) {
  const { db } = useMockStore();
  const branch = db.branches.find((row) => row.id === id);
  const [edit, setEdit] = useState(false);
  const { run, feedback } = useFeedback();
  const fields = [field("name"), field("phone"), field("email"), field("addressLine1", "Street address"), field("locality"), field("city"), field("state"), field("postalCode", "PIN code"), field("businessLineCodes", "Business lines", db.businessLines.map((item) => ({ value: item.code, label: item.name })), true), num("deliveryRadiusM", "Delivery radius (m)"), num("defaultPackageWeightKg", "Default weight (kg)"), num("defaultPackageLengthCm", "Default length (cm)"), num("defaultPackageBreadthCm", "Default breadth (cm)"), num("defaultPackageHeightCm", "Default height (cm)")];
  if (id === "new" || (branch && edit)) return <Panel title={branch ? "Edit branch" : "New branch"}>
    <Form fields={fields} initial={branch ?? { state: "Tamil Nadu", deliveryRadiusM: 8000, defaultPackageWeightKg: 1, defaultPackageLengthCm: 20, defaultPackageBreadthCm: 15, defaultPackageHeightCm: 10 }} label={branch ? "Save branch" : "Create branch"} submit={(values) => {
      const data = branchFormSchema.parse({ ...values, businessLineCodes: multi(values.businessLineCodes), deliveryRadiusM: number(values.deliveryRadiusM), defaultPackageWeightKg: number(values.defaultPackageWeightKg), defaultPackageLengthCm: number(values.defaultPackageLengthCm), defaultPackageBreadthCm: number(values.defaultPackageBreadthCm), defaultPackageHeightCm: number(values.defaultPackageHeightCm) });
      if (branch) { localBranchesAdapter.update(branch.id, data); setEdit(false); } else router.replace(detail("branches", localBranchesAdapter.create(data).id));
    }} /><Actions><Button label="Cancel" onPress={() => branch ? setEdit(false) : router.replace("/branches")} /></Actions>
  </Panel>;
  if (branch) return <>
    <Panel title={branch.name} caption={`${branch.branchCode}${branch.isPrimary ? " · Primary branch" : ""}`} action={<Status value={branch.status} />}><Copy>{branch.addressLine1}, {branch.locality}, {branch.city}, {branch.state} {branch.postalCode}</Copy>
      <Actions><Button label="Edit branch" primary onPress={() => setEdit(true)} />{branch.status !== "CLOSED" ? <Button label={branch.status === "ACTIVE" ? "Deactivate" : "Activate"} onPress={() => void run(() => localBranchesAdapter.setStatus(branch.id, branch.status === "ACTIVE" ? "DEACTIVATE" : "ACTIVATE"))} /> : null}
        {!branch.isPrimary && branch.status === "ACTIVE" ? <Button label="Set primary" onPress={() => void run(() => localBranchesAdapter.setStatus(branch.id, "SET_PRIMARY"))} /> : null}</Actions>
      <Disclosure label="Contact and delivery"><Copy>{branch.email} · {branch.phone}</Copy><Copy>{branch.deliveryRadiusM / 1000} km radius · {branch.defaultPackageWeightKg} kg · {branch.defaultPackageLengthCm} × {branch.defaultPackageBreadthCm} × {branch.defaultPackageHeightCm} cm</Copy><Copy>{db.businessLines.filter((line) => branch.businessLineCodes.includes(line.code)).map((line) => line.name).join(", ")}</Copy></Disclosure>
      {branch.status !== "CLOSED" ? <Confirm label="Close branch" message="Close this demo branch? Its history will remain available." action={() => localBranchesAdapter.setStatus(branch.id, "CLOSE")} /> : null}{feedback}
    </Panel>
    <Panel title="Seven-day operating hours"><BranchHours id={branch.id} initial={branch.operatingHours} /></Panel>
    <Panel title="Holidays">{branch.holidays.map((holiday) => <Actions key={holiday.id}><Copy>{holiday.holidayDate} · {holiday.reason} · {holiday.isClosed ? "Closed" : "Open"}</Copy><Button label={`Remove ${holiday.reason}`} onPress={() => void run(() => localBranchesAdapter.removeHoliday(branch.id, holiday.id))} /></Actions>)}
      <Form fields={[field("holidayDate", "Date (YYYY-MM-DD)"), field("reason"), field("isClosed", "Branch opening", [{ value: "true", label: "Closed" }, { value: "false", label: "Normal hours" }])]} initial={{ isClosed: true }} label="Add holiday" submit={(values) => localBranchesAdapter.addHoliday(branch.id, holidaySchema.parse({ ...values, isClosed: values.isClosed === "true" }))} />
    </Panel>
  </>;
  if (id) return <Missing />;
  return <Panel title={`${db.branches.length} branches`} action={<Button primary icon={Plus} label="Create branch" href={create("branches")} />}><Rows rows={db.branches.map((row) => ({ id: row.id, title: row.name, sub: `${row.branchCode} · ${row.city}${row.isPrimary ? " · Primary" : ""}`, status: row.status, icon: MapPin }))} href={(key) => detail("branches", key)} /></Panel>;
}
function BranchHours({ id, initial }: { id: string; initial: OperatingHourEntry[] }) {
  const [edit, setEdit] = useState(false);
  return edit ? <Form fields={initial.flatMap((item) => [
    field(`${item.dayOfWeek}Closed`, human(item.dayOfWeek), [{ value: "false", label: "Open" }, { value: "true", label: "Closed" }]),
    field(`${item.dayOfWeek}Opens`, `${human(item.dayOfWeek)} opens (HH:mm)`), field(`${item.dayOfWeek}Closes`, `${human(item.dayOfWeek)} closes (HH:mm)`),
  ])} initial={Object.fromEntries(initial.flatMap((item) => [[`${item.dayOfWeek}Closed`, item.isClosed], [`${item.dayOfWeek}Opens`, item.opensAt], [`${item.dayOfWeek}Closes`, item.closesAt]]))} label="Save weekly hours" submit={(values) => {
    localBranchesAdapter.saveOperatingHours(id, initial.map((item) => ({ ...item, isClosed: values[`${item.dayOfWeek}Closed`] === "true", opensAt: values[`${item.dayOfWeek}Opens`], closesAt: values[`${item.dayOfWeek}Closes`] }))); setEdit(false);
  }}><Button label="Cancel editing hours" onPress={() => setEdit(false)} /></Form> : <>{initial.map((item) => <Copy key={item.dayOfWeek}>{human(item.dayOfWeek)} · {item.isClosed ? "Closed" : `${item.opensAt}–${item.closesAt}`}</Copy>)}<Actions><Button label="Edit weekly hours" onPress={() => setEdit(true)} /></Actions></>;
}

export function Inventory({ id }: { id?: string }) {
  const { db } = useMockStore();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"ALL" | "LOW" | "OUT">("ALL");
  const [mode, setMode] = useState<"stock" | "request" | "settings">("stock");
  if (id && !db.inventory.some((item) => item.id === id)) return <Missing />;
  if (id) {
    const { inventory, branch, product, movements, requests } = localInventoryAdapter.getById(id);
    return <><Panel title={product?.name ?? "Stock record"} caption={`${branch?.name ?? "Branch"} · ${product?.sku ?? "—"}`}><Facts items={[{ label: "Available", value: inventory.available }, { label: "On hand", value: inventory.quantityOnHand }, { label: "Reserved", value: inventory.quantityReserved }]} /><Disclosure label="Stock thresholds and pricing"><Copy>Low-stock threshold: {inventory.lowStockThreshold} · Price override: {inventory.priceOverride === null ? "None" : formatInr(inventory.priceOverride)}</Copy></Disclosure>
      <Actions>{([["stock", "Stock movement"], ["request", "Request adjustment"], ["settings", "Stock settings"]] as const).map(([value, label]) => <Button key={value} label={label} selected={mode === value} onPress={() => setMode(value)} />)}</Actions>
      {mode === "settings" ? <Form key="settings" fields={[num("lowStockThreshold"), num("priceOverride", "Price override (optional)"), num("compareAtPriceOverride", "MRP override (optional)")]} initial={inventory} submit={(values) => localInventoryAdapter.updateSettings(id, inventorySettingsSchema.parse({ lowStockThreshold: number(values.lowStockThreshold), priceOverride: values.priceOverride?.trim() ? number(values.priceOverride) : null, compareAtPriceOverride: values.compareAtPriceOverride?.trim() ? number(values.compareAtPriceOverride) : null }))} /> :
        <Form key={mode} fields={[...(mode === "stock" ? [field("movementType", "Movement", opts(["STOCK_RECEIVED", "MANUAL_ADJUSTMENT"]))] : []), num("quantityChange", "Units (+ to add, − to remove)"), field("reason")]} initial={{ movementType: "STOCK_RECEIVED" }} label={mode === "stock" ? "Save stock movement" : "Submit local adjustment request"} submit={(values) => {
          if (mode === "request") localInventoryAdapter.createAdjustmentRequest(id, number(values.quantityChange), values.reason ?? "");
          else localInventoryAdapter.adjustStock(id, stockAdjustmentSchema.parse({ ...values, quantityChange: number(values.quantityChange) }));
        }} />}
    </Panel><Panel title="Movement history"><Rows rows={movements.map((entry) => ({ id: entry.id, title: `${human(entry.movementType)} · ${entry.quantityChange > 0 ? "+" : ""}${entry.quantityChange}`, sub: `${formatShortDate(entry.createdAt)} · ${entry.reason}`, value: `${entry.quantityAfter} on hand` }))} /></Panel>
      <Panel title="Adjustment requests"><Rows rows={requests.map((entry) => ({ id: entry.id, title: entry.reason, status: entry.status, sub: formatShortDate(entry.createdAt), value: `${entry.quantityChange} units` }))} /></Panel></>;
  }
  const rows = localInventoryAdapter.list({ search, stockFilter: filter });
  return <Panel title={`${rows.length} stock records`}><FieldGrid><FieldCell><Input label="Search stock" value={search} onChangeText={setSearch} icon={Search} /></FieldCell><FieldCell><BranchSelect /></FieldCell></FieldGrid><Actions>{([["ALL", "All stock"], ["LOW", "Low stock"], ["OUT", "Out of stock"]] as const).map(([value, label]) => <Button key={value} label={label} selected={filter === value} onPress={() => setFilter(value)} />)}</Actions>
    <Rows key={`${search}:${filter}`} rows={rows.map((entry) => ({ id: entry.id, title: entry.productName, sub: `${entry.branchName} · ${entry.sku} · ${entry.quantityReserved} reserved`, value: `${entry.available} available`, status: entry.isOut ? "OUT_OF_STOCK" : entry.isLow ? "LOW_STOCK" : undefined, icon: Boxes }))} href={(key) => detail("inventory", key)} /></Panel>;
}

export function Team({ id }: { id?: string }) {
  const { db, auth } = useMockStore();
  const row = db.staff.find((entry) => entry.id === id);
  const { run, feedback } = useFeedback();
  if (id === "new") return <Panel title="Invite seller staff"><Copy>Only the SELLER_STAFF role can be invited. No email will be sent.</Copy>
    <Form fields={[field("name"), field("email"), field("phone"), field("branchIds", "Branch access", named(db.branches), true)]} label="Create simulated invite" submit={(values: Values) => router.replace(detail("team", localTeamAdapter.invite(inviteStaffSchema.parse({ ...values, branchIds: multi(values.branchIds), roleCode: "SELLER_STAFF" })).id))} />
  </Panel>;
  if (row) return <Panel title={row.name} caption={human(row.roleCode)} action={<Status value={row.status} />}><Copy>{row.email} · {row.phone}</Copy><Copy>Branches: {db.branches.filter((branch) => row.branchIds.includes(branch.id)).map((branch) => branch.name).join(", ")}</Copy><Disclosure label="Membership dates"><Copy>Invited {formatShortDate(row.invitedAt)} · Joined {formatShortDate(row.joinedAt)}</Copy></Disclosure>
    {row.roleCode === "SELLER_STAFF" && row.status !== "REVOKED" ? <><Actions><Button label={row.status === "ACTIVE" ? "Deactivate" : "Activate"} onPress={() => void run(() => localTeamAdapter.updateStatus(row.id, row.status === "ACTIVE" ? "INACTIVE" : "ACTIVE"))} /></Actions><Confirm label="Revoke access" message="This staff member will lose access in the demo." action={() => localTeamAdapter.updateStatus(row.id, "REVOKED")} /></> : null}{feedback}
  </Panel>;
  if (id) return <Missing />;
  return <Panel title={`${db.staff.length} team members`} action={<Button href={create("team")} label="Invite staff" primary icon={Plus} />}>{auth.role === "SELLER_STAFF" ? <Copy>Staff access is view-only.</Copy> : null}<Rows rows={db.staff.map((entry) => ({ id: entry.id, title: entry.name, sub: `${entry.email} · ${human(entry.roleCode)}`, status: entry.status, icon: UserRound }))} href={(key) => detail("team", key)} /></Panel>;
}

export function Missing() { return <Panel title="Record not found"><Copy>This record may have been removed or replaced by a different demo scenario. Return to the list to choose another record.</Copy></Panel>; }

const styles = StyleSheet.create({
  categories: { gap: 8, padding: 3, paddingBottom: 8 },
  category: { width: 138, minHeight: 106, borderWidth: 1, borderColor: p.border, borderRadius: 13, padding: 9, gap: 7, backgroundColor: p.surfaceSubtle },
  categoryActive: { borderColor: p.blue, backgroundColor: p.blueSoft }, focus: { outlineWidth: 2, outlineStyle: "solid", outlineColor: p.focus },
  categoryName: { fontFamily: f.semibold, fontSize: 14, color: p.ink, lineHeight: 18 },
  productLead: { flexDirection: "row", flexWrap: "wrap", gap: 14, alignItems: "center" }, productInfo: { flexGrow: 1, flexShrink: 1, flexBasis: 250, minWidth: 0, gap: 8 },
});
