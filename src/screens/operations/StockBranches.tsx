import { useState } from "react";
import { z } from "zod";
import { ApiError } from "../../api/client";
import { at, branch, branchInput, days, decimal, decimalInput, hours, integer, integerInput, listPage, read, ref, text, timeRange, uuid, write } from "../../api/liveOperations";
import { confirmedWrites, reads } from "../../api/operations";
import { getOffers } from "../../api/sellerReads";
import { sellerWrites, stockAfterDelta } from "../../api/workspace";
import { Platform, View } from "react-native";
import { Button, Card, Chip, Copy, Nav } from "./Workspace";
import { clean, Confirm, type Fields, LiveForm, Pages, Records, Result, useLive } from "./liveUi";
import { SellerLimit } from "../../config/SellerLimit";
import { useSellerConfiguration } from "../../config/sellerConfiguration";

const branchFields = [["name", "Branch name"], ["phone", "10-digit branch phone"], ["email", "Branch email"],
  ["addressLine1", "Street address"], ["addressLine2", "Address line 2"], ["locality", "Locality"], ["city", "City"],
  ["state", "State"], ["postalCode", "Postal code"], ["countryCode", "Country code (two letters)"],
  ["latitude", "Latitude"], ["longitude", "Longitude"], ["deliveryRadiusM", "Delivery radius (metres)"],
  ["defaultPackageWeightKg", "Default weight (kg)"], ["defaultPackageLengthCm", "Default length (cm)"],
  ["defaultPackageBreadthCm", "Default breadth (cm)"], ["defaultPackageHeightCm", "Default height (cm)"]] as const;
const inputs = (values: Record<string, string>) => Object.fromEntries(Object.entries(clean(values)).map(([key, value]) =>
  [key, ["latitude", "longitude", "deliveryRadiusM"].includes(key) || key.startsWith("defaultPackage") ? decimalInput(value) : value]));
export const branchList = z.array(branch);
export function Branches({ id }: { id?: string }) { return id ? <BranchDetail id={id} /> : <BranchList />; }
function BranchList() {
  const query = useLive(["branches"], (signal) => read(reads.branches, branchList, signal));
  return <><Card title="Seller branches">
    <SellerLimit limit="seller.branch.max_count" label="Maximum branches" />
    <Result query={query}>{(rows) => <Records rows={rows}>{(row) =>
      <Nav key={row.id} to={{ pathname: "/branches/[branchId]", params: { branchId: row.id } }}
        label={`${row.name} · ${row.city} · ${row.status}${row.isPrimary ? " · Primary" : ""}`} light />}</Records>}</Result>
  </Card>{query.isSuccess && <LiveForm title="Create branch" fields={branchFields} task={async (values) =>
    write(reads.branches, "POST", branchInput.parse(inputs(values)))} />}</>;
}
function BranchDetail({ id }: { id: string }) {
  const path = at(reads.branches, id);
  const query = useLive(["branches", id], (signal) => read(path, branch, signal));
  return <Result query={query}>{(row) => {
    const editable = row.status !== "CLOSED" && row.status !== "SUSPENDED";
    const setup = row.status === "DRAFT" || row.status === "INACTIVE";
    const fields: Fields = branchFields.filter(([key], index) => setup || index < 3 || key.startsWith("defaultPackage"))
      .map(([key, label]) => [key, label, String(row[key] ?? "")]);
    return <>
      <Card title={row.name}>
        <Copy>{row.branchCode} · {row.status}{row.isPrimary ? " · Primary" : ""}</Copy>
        <Copy>{row.addressLine1}, {row.city}, {row.state} {row.postalCode}</Copy>
        {row.acceptsOrders !== undefined && <Copy>{row.acceptsOrders ? "Accepting orders" : "Not accepting orders"}</Copy>}
        {row.status === "ACTIVE" && row.acceptsOrders !== undefined && <Confirm label={row.acceptsOrders ? "Stop accepting orders" : "Start accepting orders"}
          task={() => write(path, "PATCH", { acceptsOrders: !row.acceptsOrders })} />}
        {editable && !row.isPrimary && <Confirm label="Set as primary branch" task={() => write(`${path}/set-primary`, "POST")} />}
        {setup && <Confirm label="Activate branch" task={() => write(`${path}/activate`, "POST")} />}
        {row.status === "ACTIVE" && <Confirm label="Deactivate branch" task={() => write(`${path}/deactivate`, "POST")} />}
        {editable && <Confirm label="Close branch" task={() => write(`${path}/close`, "POST")} />}
      </Card>
      {editable && <LiveForm title="Edit branch details" key={JSON.stringify(fields)} fields={fields} task={async (values) => {
        const changes = inputs(Object.fromEntries(fields.filter(([key, , value]) => values[key].trim() !== value).map(([key]) => [key, values[key]])));
        if (!Object.keys(changes).length) throw new ApiError("Enter a changed value. Blank fields do not clear saved values.");
        return write(path, "PATCH", branchInput.partial().parse(changes));
      }} />}
      <Card title="Business lines">
        <Records rows={row.businessLines.filter((line) => line.isActive)}>{(line) => <Copy key={line.businessLine.id}>{line.businessLine.name} · {line.businessLine.code}</Copy>}</Records>
        {setup && <LiveForm title="Set approved business lines" fields={[["codes", "Approved business-line codes (comma separated)",
          row.businessLines.filter((line) => line.isActive).map((line) => line.businessLine.code).join(", ")]]} task={async ({ codes }) =>
          write(`${path}/business-lines`, "PUT", { businessLineCodes: z.array(z.string().trim().min(2).max(60)).max(20).parse([...new Set(codes.split(",").map((part) => part.trim()).filter(Boolean))]) })} />}
      </Card>
      <Card title="Operating hours">
        {days.map((day) => { const value = row.operatingHours.find((entry) => entry.dayOfWeek === day); return <Copy key={day}>
          {day}: {value ? value.isClosed ? "Closed" : `${value.opensAt}–${value.closesAt}` : "Not configured"}
        </Copy>; })}
        {setup && <LiveForm title="Set all seven days" key={JSON.stringify(row.operatingHours)}
          fields={days.flatMap((day) => {
            const value = row.operatingHours.find((entry) => entry.dayOfWeek === day);
            return [[`${day}_open`, `${day} opening (HH:MM)`, value?.opensAt ?? ""], [`${day}_close`, `${day} closing (both blank means closed)`, value?.closesAt ?? ""]] as const;
          })} task={async (values) => write(`${path}/operating-hours`, "PUT", { hours: hours.parse(days.map((dayOfWeek) => {
            const opensAt = values[`${dayOfWeek}_open`].trim(), closesAt = values[`${dayOfWeek}_close`].trim();
            return { dayOfWeek, isClosed: !opensAt && !closesAt, opensAt, closesAt };
          })) })} />}
      </Card>
      <Card title="Branch holidays">
        <Records rows={row.holidays}>{(holiday) => <Card key={holiday.id} title={holiday.holidayDate.slice(0, 10)}>
          <Copy>{holiday.isClosed ? "Closed" : `${holiday.opensAt}–${holiday.closesAt}`}{holiday.reason ? ` · ${holiday.reason}` : ""}</Copy>
          {editable && <>
            <HolidayForm path={at(`${path}/holidays`, holiday.id)} holiday={holiday} />
            <Confirm label="Remove holiday" task={() => write(at(`${path}/holidays`, holiday.id), "DELETE")} />
          </>}
        </Card>}</Records>
        {editable && <HolidayForm path={`${path}/holidays`} />}
      </Card>
    </>;
  }}</Result>;
}
function HolidayForm({ path, holiday }: { path: `/${string}`; holiday?: z.infer<typeof branch>["holidays"][number] }) {
  return <LiveForm title={holiday ? "Edit holiday" : "Add holiday"} fields={[
    ...(!holiday ? [["date", "Holiday date (YYYY-MM-DD)"]] as const : []),
    ["reason", "Reason (optional)", holiday?.reason ?? ""], ["opensAt", "Opening (HH:MM)", holiday?.opensAt ?? ""],
    ["closesAt", "Closing (both blank means closed)", holiday?.closesAt ?? ""],
  ]} task={async (values) => {
    const { reason, opensAt, closesAt } = clean(values);
    return write(path, holiday ? "PATCH" : "POST", {
      ...(holiday ? {} : { holidayDate: z.iso.date().parse(values.date.trim()) }),
      reason: z.string().max(250).optional().parse(reason), ...timeRange.parse({ isClosed: !opensAt && !closesAt, opensAt, closesAt }),
    });
  }} />;
}
const team = z.array(z.object({ id: uuid, roleCode: text, status: text, user: z.object({ email: text.nullish(), phoneE164: text.nullish() }) }));
export function Team() {
  const query = useLive(["team"], (signal) => read(reads.team, team, signal));
  return <Card title="Seller team">
    <SellerLimit limit="seller.staff.max_count" label="Maximum active staff" />
    <Result query={query}>{(rows) => <>
      <Records rows={rows}>{(member) => <Card key={member.id} title={member.user.email ?? member.user.phoneE164 ?? "Team member"}>
        <Copy>{member.roleCode} · {member.status}</Copy>
        {member.roleCode === "SELLER_STAFF" && <>
          {(["ACTIVE", "INACTIVE", "REVOKED"] as const).filter((status) => status !== member.status).map((status) =>
            <Confirm key={status} label={`Set status to ${status.toLowerCase()}`} task={() => write(at(reads.team, member.id), "PATCH", { status })} />)}
          {member.status !== "REVOKED" && <Confirm label="Remove staff access" task={() => write(at(reads.team, member.id), "DELETE")} />}
        </>}
      </Card>}</Records>
      <LiveForm title="Invite seller staff" fields={[["phone", "10-digit Indian mobile number"]]}
        task={async ({ phone }) => confirmedWrites.inviteStaff(phone.trim())} />
    </>}</Result>
  </Card>;
}
const stockQty = integer.max(100000000);
const stock = z.object({ id: uuid, quantityOnHand: integer, quantityAvailable: integer, quantityReserved: integer,
  lowStockThreshold: integer.nullable(), priceOverride: decimal.nullish(), compareAtPriceOverride: decimal.nullish(), sellerConfirmationRequired: z.boolean(),
  branch: ref, offer: z.object({ sellerSku: text, product: ref }) });
const movement = z.object({ id: uuid, movementType: text, quantityChange: z.number().int(), quantityAfter: integer, reason: text.nullish(), createdAt: text });
const adjustments = z.array(z.object({ id: uuid, status: text, quantityChange: z.number().int(), reason: text, branch: ref }));
export function Inventory() {
  const [branchId, setBranchId] = useState<string>();
  const branchConfiguration = useSellerConfiguration(
    Platform.OS === "android" ? "ANDROID" : Platform.OS === "ios" ? "IOS" : "WEB",
    branchId,
  );
  const [stockFilter, setStockFilter] = useState<"all" | "low" | "out">("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string>();
  const branches = useLive(["branches"], (signal) => read(reads.branches, branchList, signal));
  const query = useLive(["inventory", branchId, page], (signal) => read(reads.inventory, listPage(stock), signal, { branchId, page }));
  const requests = useLive(["inventory", "adjustments"], (signal) => read(reads.adjustments, adjustments, signal));
  return <>
    <Card title="Filter by branch">
      {branchId && branchConfiguration.error ? <Copy>Branch configuration is unavailable. Inventory remains subject to server checks.</Copy> : null}
      <Button label={!branchId ? "All branches · selected" : "All branches"} action={() => { setBranchId(undefined); setPage(1); setSelected(undefined); }} />
      <Result query={branches}>{(rows) => <Records rows={rows}>{(row) => <Button key={row.id}
        label={`${row.name}${branchId === row.id ? " · selected" : ""}`} action={() => { setBranchId(row.id); setPage(1); setSelected(undefined); }} />}</Records>}</Result>
    </Card>
    <Card title="Branch stock">
      <View accessibilityRole="radiogroup" accessibilityLabel="Filter stock on this page" style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {([["all", "All stock"], ["low", "Low stock"], ["out", "Out of stock"]] as const).map(([key, label]) =>
          <Chip key={key} label={label} active={stockFilter === key} onPress={() => setStockFilter(key)} />)}
      </View>
      <Result query={query}>{({ items, pagination }) => <>
        <Records empty="No stock matches on this page." rows={items.filter((row) => stockFilter === "all" || (stockFilter === "out" ?
          row.quantityAvailable === 0 : row.quantityAvailable > 0 && row.lowStockThreshold !== null && row.quantityAvailable <= row.lowStockThreshold))}>{(row) => <Card key={row.id} title={row.offer.product.name}>
          <Copy>{row.branch.name} · {row.offer.sellerSku}</Copy>
          <Copy>Available {row.quantityAvailable} · Reserved {row.quantityReserved} · On hand {row.quantityOnHand}</Copy>
          {row.quantityAvailable === 0 ? <Copy>Out of stock</Copy> : row.lowStockThreshold !== null && row.quantityAvailable <= row.lowStockThreshold && <Copy>Low stock</Copy>}
          <Button label={selected === row.id ? "Hide stock actions" : "Manage stock"} action={() => setSelected(selected === row.id ? undefined : row.id)} />
          {selected === row.id && <StockActions row={row} />}
        </Card>}</Records>
        <Pages page={page} total={pagination.totalPages} select={setPage} />
      </>}</Result>
      {branchId && query.isSuccess && <InventoryCreate key={branchId} branchId={branchId} />}
    </Card>
    <Card title="Adjustment requests">
      <Result query={requests}>{(rows) => <Records rows={rows}>{(row) => <Copy key={row.id}>{row.branch.name} · {row.quantityChange} · {row.status} · {row.reason}</Copy>}</Records>}</Result>
    </Card>
  </>;
}
function InventoryCreate({ branchId }: { branchId: string }) {
  const [page, setPage] = useState(1);
  const [offerId, setOfferId] = useState<string>();
  const offers = useLive(["inventory", "eligible-offers", page], (signal) => getOffers({ status: "ACTIVE", page }, signal));
  return <Card title="Add stock for an offer">
    <Result query={offers}>{({ items, pagination }) => <>
      <Records rows={items}>{(row) => <Button key={row.id} label={`${row.product.name} · ${row.sellerSku}${row.id === offerId ? " · selected" : ""}`}
        action={() => setOfferId(row.id)} />}</Records>
      <Pages page={page} total={pagination.totalPages} select={(value) => { setPage(value); setOfferId(undefined); }} />
      {offerId && <LiveForm key={offerId} title="Set opening stock" fields={[["initial", "Initial units", "0"]]} task={async ({ initial }) =>
        write(reads.inventory, "POST", { branchId, offerId, initialQuantity: stockQty.parse(integerInput(initial)) })} />}
    </>}</Result>
  </Card>;
}
function StockActions({ row }: { row: z.infer<typeof stock> }) {
  const [page, setPage] = useState(1);
  const path = at(reads.inventory, row.id);
  const movements = useLive(["inventory", row.id, "movements", page], (signal) => read(`${path}/movements`, listPage(movement), signal, { page }));
  const fields = [["quantity", "Signed whole-unit change"], ["reason", "Reason (3–500 characters)"]] as const;
  const money = z.number().min(0.01).max(999999999999.99).refine((n) => /^\d+(\.\d{1,2})?$/.test(String(n)));
  return <>
    {(["STOCK_RECEIVED", "MANUAL_ADJUSTMENT"] as const).map((movementType) =>
      <LiveForm key={movementType} title={movementType === "STOCK_RECEIVED" ? "Receive stock" : "Adjust stock manually"} fields={fields}
        task={async ({ quantity, reason }) => sellerWrites.adjustStock(row.id, {
          quantityChange: z.number().int().min(-100000000).max(100000000).parse(integerInput(quantity)), reason, movementType,
        }, { onHand: row.quantityOnHand, reserved: row.quantityReserved })} />)}
    <LiveForm title="Request an adjustment" fields={fields} task={async ({ quantity, reason }) => {
      const quantityChange = z.number().int().min(-1000000).max(1000000).parse(integerInput(quantity));
      stockAfterDelta(row.quantityOnHand, row.quantityReserved, quantityChange);
      return write(`${path}/adjustment-requests`, "POST", { quantityChange, reason: z.string().trim().min(3).max(500).parse(reason) });
    }} />
    <LiveForm title="Stock settings" key={`${row.lowStockThreshold}:${row.priceOverride}:${row.compareAtPriceOverride}:${row.sellerConfirmationRequired}`}
      fields={[["threshold", "Low-stock threshold (blank clears)", String(row.lowStockThreshold ?? "")],
        ["price", "Price override (blank clears)", String(row.priceOverride ?? "")],
        ["compareAt", "Compare-at override (blank clears)", String(row.compareAtPriceOverride ?? "")],
        ["confirm", "Seller confirmation required (yes/no)", row.sellerConfirmationRequired ? "yes" : "no"]]}
      task={async ({ threshold, price, compareAt, confirm }) => write(`${path}/settings`, "PATCH", {
        lowStockThreshold: threshold.trim() ? stockQty.parse(integerInput(threshold)) : null,
        priceOverride: price.trim() ? money.parse(decimalInput(price)) : null,
        compareAtPriceOverride: compareAt.trim() ? money.parse(decimalInput(compareAt)) : null,
        sellerConfirmationRequired: z.enum(["yes", "no"]).parse(confirm.trim().toLowerCase()) === "yes",
      })} />
    <Card title="Stock movements"><Result query={movements}>{({ items, pagination }) => <>
      <Records rows={items}>{(item) => <Copy key={item.id}>{item.createdAt} · {item.movementType} · {item.quantityChange} · Balance {item.quantityAfter}{item.reason ? ` · ${item.reason}` : ""}</Copy>}</Records>
      <Pages page={page} total={pagination.totalPages} select={setPage} />
    </>}</Result></Card>
  </>;
}
