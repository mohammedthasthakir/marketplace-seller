import { useState } from "react";
import { TextInput } from "react-native";
import { z } from "zod";
import { shareEarnings } from "../../adapters/shareEarnings";
import { at, decimal, financePage, integer, read, ref, scoped, text, uuid, write } from "../../api/liveOperations";
import { reads } from "../../api/operations";
import { payoutCreate, taxCreate } from "../../api/workspace";
import { useAccess } from "../../auth";
import { Button, Card, Copy, Nav } from "./Workspace";
import { clean, Confirm, LiveForm, Pages, Records, Result, useLive } from "./liveUi";
import { branchList } from "./StockBranches";

const currency = text;
const status = text;
const id = uuid;
const payoutRow = z.object({ id, payoutNumber: text, amount: decimal, currency, status });
const settlement = z.object({
  id, settlementNumber: text, status, currency, grossAmount: decimal, deductions: decimal, adjustments: decimal, netAmount: decimal,
  periodStart: text, periodEnd: text, payouts: z.array(payoutRow).optional(),
  items: z.array(z.object({ id, amount: decimal, status, sellerOrder: z.object({ orderNumber: text }) })).optional(),
});
function SettlementRow({ row }: { row: z.infer<typeof settlement> }) {
  return <Card title={row.settlementNumber}>
    <Copy>{row.status} · {row.periodStart.slice(0, 10)} to {row.periodEnd.slice(0, 10)}</Copy>
    <Copy>Gross {row.currency} {row.grossAmount} · Deductions {row.deductions} · Adjustments {row.adjustments} · Net {row.currency} {row.netAmount}</Copy>
    {row.items && <Records rows={row.items} empty="No settlement line items.">{(item) => <Copy key={item.id}>{item.sellerOrder.orderNumber} · {item.status} · {row.currency} {item.amount}</Copy>}</Records>}
    {row.payouts && <Records rows={row.payouts} empty="No payouts recorded.">{(item) => <Copy key={item.id}>{item.payoutNumber} · {item.status} · {item.currency} {item.amount}</Copy>}</Records>}
  </Card>;
}
export function Settlements({ id }: { id?: string }) {
  return id ? <SettlementDetail id={id} /> : <SettlementList />;
}
function SettlementDetail({ id }: { id: string }) {
  const query = useLive(["settlements", id], (signal) => read(at(reads.settlements, id), settlement, signal));
  return <Result query={query}>{(row) => <SettlementRow row={row} />}</Result>;
}
function SettlementList() {
  const [page, setPage] = useState(1);
  const query = useLive(["settlements", page], (signal) => read(reads.settlements, financePage(settlement), signal, { page }));
  return <Card title="Seller settlements"><Result query={query}>{(rows) => <>
    <Records rows={rows.data}>{(row) => <Nav key={row.id} to={{ pathname: "/settlements/[settlementId]", params: { settlementId: row.id } }}
      label={`${row.settlementNumber} · ${row.status} · ${row.currency} ${row.netAmount}`} light />}</Records>
    <Pages page={page} total={Math.ceil(rows.total / rows.limit)} select={setPage} />
  </>}</Result></Card>;
}
const dateRange = z.object({ from: z.iso.date().optional(), to: z.iso.date().optional() })
  .refine((value) => !value.from || !value.to || value.from <= value.to, "End date must not precede the start date.");
const earnings = z.object({ id, currency, sellerPayableAmount: decimal, commissionAmount: decimal, taxAmount: decimal,
  sellerOrder: z.object({ orderNumber: text }), calculatedAt: text });
const plan = z.object({ id, status, effectiveFrom: text, plan: ref.extend({
  rules: z.array(z.object({ id, commissionType: text, percentageRate: decimal.nullish(), fixedAmount: decimal.nullish() })),
}) });
const hold = z.object({ id, reason: text, status, currency, amount: decimal });
export function Earnings() {
  const [range, setRange] = useState<z.infer<typeof dateRange>>({});
  const [page, setPage] = useState(1);
  const [holdPage, setHoldPage] = useState(1);
  const query = useLive(["earnings", range, page], (signal) => read(reads.earnings, financePage(earnings), signal, {
    from: range.from, to: range.to ? `${range.to}T23:59:59.999Z` : undefined, page,
  }));
  const commission = useLive(["commission"], (signal) => read(reads.commission, z.object({ current: plan.nullable(), history: z.array(plan) }), signal));
  const holds = useLive(["holds", holdPage], (signal) => read(reads.holds, financePage(hold).extend({ activeSummary: z.object({ count: integer }) }), signal, { page: holdPage }));
  return <>
    <Card title="Earnings by order">
      <DateFilter range={range} setRange={(value) => { setRange(value); setPage(1); }} />
      <Result query={query}>{(rows) => <>
        <Records rows={rows.data}>{(row) => <Card key={row.id} title={row.sellerOrder.orderNumber}>
          <Copy>Calculated {row.calculatedAt.slice(0, 10)} · Payable {row.currency} {row.sellerPayableAmount}</Copy>
          <Copy>Commission {row.currency} {row.commissionAmount} · Tax {row.currency} {row.taxAmount}</Copy>
        </Card>}</Records>
        <Pages page={page} total={Math.ceil(rows.total / rows.limit)} select={setPage} />
        <Confirm label="Export server CSV" task={async () => {
          await shareEarnings(await read("/seller/earnings/export", text, undefined, {
            from: range.from, to: range.to ? `${range.to}T23:59:59.999Z` : undefined,
          }));
        }} />
      </>}</Result>
    </Card>
    <Card title="Commission"><Result query={commission}>{({ current, history }) => <>
      {current ? <><Copy>Current plan: {current.plan.name}</Copy><Records rows={current.plan.rules} empty="No active rules returned.">
        {(rule) => <Copy key={rule.id}>{rule.commissionType}{rule.percentageRate != null ? ` · Rate ${rule.percentageRate}` : ""}{rule.fixedAmount != null ? ` · Fixed amount ${rule.fixedAmount}` : ""}</Copy>}
      </Records></> : <Copy>No current commission plan.</Copy>}
      <Records rows={history} empty="No prior assignments.">{(entry) => <Copy key={entry.id}>{entry.plan.name} · {entry.status} · {entry.effectiveFrom.slice(0, 10)}</Copy>}</Records>
    </>}</Result></Card>
    <Card title="Financial holds"><Result query={holds}>{(rows) => <>
      <Copy>{rows.activeSummary.count} active holds</Copy>
      <Records rows={rows.data}>{(row) => <Copy key={row.id}>{row.reason} · {row.status} · {row.currency} {row.amount}</Copy>}</Records>
      <Pages page={holdPage} total={Math.ceil(rows.total / rows.limit)} select={setHoldPage} />
    </>}</Result></Card>
  </>;
}
function DateFilter({ range, setRange }: { range: z.infer<typeof dateRange>; setRange: (range: z.infer<typeof dateRange>) => void }) {
  const [from, setFrom] = useState(range.from ?? "");
  const [to, setTo] = useState(range.to ?? "");
  const [error, setError] = useState(false);
  return <><Copy>Reporting dates (UTC): {range.from ?? "Any start"} to {range.to ?? "Any end"}</Copy>
    <DateFields from={from} to={to} setFrom={setFrom} setTo={setTo} />
    <Button label="Apply dates" action={() => {
      const result = dateRange.safeParse({ from: from.trim() || undefined, to: to.trim() || undefined });
      setError(!result.success);
      if (result.success) setRange(result.data);
    }} />
    {error && <Copy>Enter dates as YYYY-MM-DD with the end on or after the start.</Copy>}
  </>;
}
function DateFields({ from, to, setFrom, setTo }: { from: string; to: string; setFrom: (value: string) => void; setTo: (value: string) => void }) {
  return <>{([[from, setFrom, "Start date (YYYY-MM-DD)"], [to, setTo, "End date (YYYY-MM-DD)"]] as const).map(([value, change, label]) =>
    <TextInput key={label} accessibilityLabel={label} placeholder={label} placeholderTextColor="#465770" value={value} onChangeText={change}
      style={{ minHeight: 48, borderWidth: 1, borderColor: "#7989a0", borderRadius: 8, padding: 10, fontSize: 16 }} />)}</>;
}
const profile = z.object({ id, providerCode: text, accountHolderName: text.nullish(), maskedAccountNumber: text.nullish(),
  isDefault: z.boolean(), isVerified: z.boolean() });
export function Payouts() {
  const seller = useAccess((state) => state.sellerId)!;
  const path = scoped(seller, "payout-profiles");
  const query = useLive(["payout-profiles"], (signal) => read(path, z.array(profile), signal));
  const history = useLive(["payout-history"], (signal) => read(`${path}/history`, z.array(settlement), signal));
  return <>
    <Card title="Payout beneficiaries"><Result query={query}>{(rows) => <>
      <Records rows={rows}>{(row) => <Card key={row.id} title={row.providerCode}>
        <Copy>{row.accountHolderName ?? "No holder name"} · {row.maskedAccountNumber ? `Ending in ${row.maskedAccountNumber.match(/\d{2,4}$/)?.[0] ?? "unavailable"}` : "No masked account"} · {row.isVerified ? "Verified" : "Unverified"}{row.isDefault ? " · Default" : ""}</Copy>
        <Confirm label="Deactivate beneficiary" task={() => write(`${at(path, row.id)}/deactivate`, "POST")} />
      </Card>}</Records>
      <LiveForm title="Register payout beneficiary" fields={[["providerCode", "Provider code"], ["beneficiaryReference", "Provider-issued beneficiary reference"],
        ["accountHolderName", "Account holder name (optional)"], ["maskedAccountNumber", "Already masked account value (optional)"],
        ["bankIfsc", "Bank IFSC (optional)"]]} task={async (values) => write(path, "POST", payoutCreate.parse(clean(values)))} />
      <Copy>Use a provider-issued reference. Do not enter a full bank account number.</Copy>
    </>}</Result></Card>
    <Card title="Payout history"><Result query={history}>{(rows) => <Records rows={rows}>{(row) => <SettlementRow key={row.id} row={row} />}</Records>}</Result></Card>
  </>;
}
const tax = z.object({ id, gstinLastFour: text, stateCode: text, status, legalName: text.nullish(), effectiveFrom: text,
  branches: z.array(z.object({ id, branchId: uuid, isActive: z.boolean(), branch: ref })) });
export function Tax() {
  const [selected, select] = useState<string>();
  const seller = useAccess((state) => state.sellerId)!;
  const path = scoped(seller, "tax-registrations");
  const query = useLive(["tax"], (signal) => read(path, z.array(tax), signal));
  return <Card title="GST registrations">
    {selected ? <><Button label="Back to GST list" action={() => select(undefined)} /><TaxDetail path={at(path, selected)} /></> :
      <Result query={query}>{(rows) => <>
        <Records rows={rows}>{(row) => <Button key={row.id} label={`GSTIN ending ${row.gstinLastFour} · ${row.status}`} action={() => select(row.id)} />}</Records>
        <LiveForm title="Submit GST registration" fields={[["gstin", "GSTIN"], ["legalName", "Legal name (optional)"],
          ["effectiveFrom", "Effective from (YYYY-MM-DD)"], ["effectiveTo", "Effective to (optional)"]]}
          task={async (values) => write(path, "POST", taxCreate.parse({ ...clean(values), gstin: values.gstin.trim().toUpperCase() }))} />
      </>}</Result>}
  </Card>;
}
function TaxDetail({ path }: { path: `/${string}` }) {
  const query = useLive(["tax", path], (signal) => read(path, tax, signal));
  const branches = useLive(["branches"], (signal) => read(reads.branches, branchList, signal));
  const effective = z.object({ effectiveFrom: z.iso.date(), effectiveTo: z.iso.date().optional() })
    .refine((value) => !value.effectiveTo || value.effectiveTo >= value.effectiveFrom, "End date must not precede the start date.");
  return <Result query={query}>{(row) => <Card title={`GSTIN ending ${row.gstinLastFour}`}>
    <Copy>{row.legalName ?? "GST registration"} · {row.status} · State {row.stateCode} · Effective {row.effectiveFrom.slice(0, 10)}</Copy>
    <Records rows={row.branches.filter((entry) => entry.isActive)} empty="No active branch mappings.">{(entry) => <Card key={entry.id} title={entry.branch.name}>
      <Confirm label="Unmap branch" task={() => write(at(`${path}/branches`, entry.branchId), "DELETE")} />
    </Card>}</Records>
    {row.status === "VERIFIED" && <Result query={branches}>{(rows) => <Records rows={rows.filter((branch) =>
      branch.status === "ACTIVE" && branch.countryCode === "IN" && !row.branches.some((entry) => entry.isActive && entry.branchId === branch.id))}
      empty="No unmapped active Indian branches.">{(branch) => <LiveForm key={branch.id} title={`Map ${branch.name}`}
        fields={[["effectiveFrom", "Effective from (YYYY-MM-DD)"], ["effectiveTo", "Effective to (optional)"]]}
        task={async (values) => write(`${path}/branches`, "POST", { branchId: branch.id, ...effective.parse(clean(values)) })} />}</Records>}</Result>}
  </Card>}</Result>;
}
