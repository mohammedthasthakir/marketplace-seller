import { useState } from "react";
import * as Clipboard from "expo-clipboard";
import { Text } from "react-native";
import { ClipboardList, Copy as CopyIcon, Download, Landmark, Plus, Receipt, ShieldAlert } from "lucide-react-native";
import { shareEarnings } from "../../adapters/shareEarnings";
import { localFinanceAdapter } from "../../adapters/local/finance";
import { localPayoutsAdapter } from "../../adapters/local/payouts";
import { localTaxAdapter, taxSchema } from "../../adapters/local/tax";
import { useMockStore } from "../../adapters/local/store";
import { Actions, Button, Confirm, Copy, Disclosure, Facts, Form, Panel, Rows, Select, Status, field, human, opts, useFeedback } from "../../components/ui/demo";
import { formatInr as money, formatShortDate as date } from "../../mocks/factories";
import { Missing } from "./Merchandise";
import { create, detail, route } from "./navigation";
import { router } from "expo-router";

export function Earnings() {
  const { db } = useMockStore();
  const data = localFinanceAdapter.summary();
  const [csv, setCsv] = useState("");
  const { run, feedback } = useFeedback();
  return <>
    <Panel title="Earnings summary" caption="Simulated amounts · No money moved">
      <Facts items={[{ label: "Gross sales", value: money(data.gross) }, { label: "Paid settlements", value: money(data.paid) }, { label: "Pending payouts", value: money(data.pending) }, { label: "Commission", value: money(data.commission) }, { label: "Active holds", value: money(data.held) }]} />
      <Actions><Button href="/settlements" label="Settlement history" /><Button href="/payouts" label="Payout profiles" /></Actions>
    </Panel>
    <Panel title="Financial holds" caption="Amounts excluded from simulated payouts"><Rows rows={db.holds.map((row) => ({ id: row.id, title: row.holdNumber, sub: `${row.orderNumber} · ${row.reason} · ${row.reasonDetails}`, status: row.status, value: money(row.amount), icon: ShieldAlert }))} /></Panel>
    <Panel title="Earnings export"><Actions><Button label={csv ? "Hide preview" : "Preview CSV"} expanded={Boolean(csv)} onPress={() => setCsv(csv ? "" : localFinanceAdapter.csv())} />
      <Button primary icon={Download} label="Download demo CSV" onPress={() => void run(async () => {
        await shareEarnings(localFinanceAdapter.csv());
      }, "")} /><Button icon={CopyIcon} label="Copy CSV" onPress={() => void run(async () => { if (!await Clipboard.setStringAsync(localFinanceAdapter.csv())) throw new Error("Clipboard access is unavailable."); }, "Demo CSV copied.")} /></Actions>
      {feedback}{csv ? <Text selectable style={{ fontSize: 14, lineHeight: 21 }}>{csv}</Text> : null}
    </Panel>
  </>;
}
export function Settlements({ id }: { id?: string }) {
  const { db } = useMockStore();
  const [status, setStatus] = useState("");
  const row = db.settlements.find((entry) => entry.id === id);
  if (row) return <><Panel title={row.settlementNumber} caption={`${row.periodStart} – ${row.periodEnd}`} action={<Status value={row.status} />}><Facts items={[{ label: "Net settlement", value: money(row.netAmount) }, { label: "Paid on", value: date(row.paidAt) }]} /><Disclosure label="Payout breakdown"><Copy>{row.payoutReference ?? "No payout reference"}</Copy><Facts items={[{ label: "Gross", value: money(row.grossAmount) }, { label: "Commission", value: money(row.commissionAmount) }, { label: "Tax", value: money(row.taxAmount) }, { label: "Adjustments", value: money(row.adjustments) }]} /></Disclosure></Panel>
    <Panel title="Included orders"><Rows rows={db.orders.filter((entry) => row.orderNumbers.includes(entry.orderNumber)).map((entry) => ({ id: entry.id, title: entry.orderNumber, value: money(entry.grandTotal) }))} href={(key) => detail("orders", key)} /></Panel></>;
  if (id) return <Missing />;
  const rows = db.settlements.filter((entry) => !status || status === entry.status);
  return <Panel title="Settlement history" caption={`${rows.length} records`}><Select label="Settlement status" value={status} change={setStatus} options={[{ value: "", label: "All statuses" }, ...opts([...new Set(db.settlements.map((entry) => entry.status))])]} /><Rows rows={rows.map((entry) => ({ id: entry.id, title: entry.settlementNumber, sub: `${entry.periodStart} to ${entry.periodEnd}`, status: entry.status, value: money(entry.netAmount), icon: Receipt }))} href={(key) => detail("settlements", key)} /></Panel>;
}
export const bankFields = [field("beneficiaryReference"), field("accountHolderName"), field("maskedAccountNumber", "Masked account (e.g. XXXXXX7720)"), field("bankIfsc", "IFSC")];
export function Payouts({ id }: { id?: string }) {
  const { db } = useMockStore();
  const { run, feedback } = useFeedback();
  const row = db.payoutProfiles.find((entry) => entry.id === id);
  if (id === "new") return <Panel title="Add demo payout profile"><Copy>Only enter fictional details and a masked account. No bank verification is performed.</Copy><Form fields={bankFields} label="Add local payout profile" submit={(values) => { localPayoutsAdapter.create(values); router.replace(route("payouts")); }} /></Panel>;
  if (row) return <Panel title={row.accountHolderName} caption={`${row.maskedAccountNumber}${row.isDefault ? " · Default" : ""}`} action={<Status value={row.isActive ? "ACTIVE" : "INACTIVE"} />}><Disclosure label="Bank and verification details"><Facts items={[{ label: "IFSC", value: row.bankIfsc }, { label: "Provider", value: row.providerCode }, { label: "Verification", value: human(row.simulatedVerification) }, { label: "Added", value: date(row.createdAt) }]} /><Copy>Beneficiary: {row.beneficiaryReference}</Copy></Disclosure>
    {row.isActive && !row.isDefault ? <Actions><Button label="Make default" onPress={() => void run(() => localPayoutsAdapter.update(row.id, "default"))} /></Actions> : null}
    {row.isActive ? <Confirm label="Deactivate profile" message="Keep this profile in demo payout history but stop using it for future simulated payouts?" action={() => localPayoutsAdapter.update(row.id, "deactivate")} /> : null}{feedback}
  </Panel>;
  if (id) return <Missing />;
  return <Panel title={`${db.payoutProfiles.length} payout profiles`} action={<Button primary icon={Plus} label="Add payout profile" href={create("payouts")} />}><Rows rows={db.payoutProfiles.map((entry) => ({ id: entry.id, title: entry.accountHolderName, sub: `${entry.maskedAccountNumber} · ${date(entry.createdAt)}${entry.isDefault ? " · Default" : ""}`, status: entry.isActive ? "ACTIVE" : "INACTIVE", icon: Landmark }))} href={(key) => detail("payouts", key)} /></Panel>;
}
export function Tax({ id }: { id?: string }) {
  const { db } = useMockStore();
  const row = db.gstRegistrations.find((entry) => entry.id === id);
  const { run, feedback } = useFeedback();
  if (id === "new") return <Panel title="Add GST registration"><Copy>Use fictional values. Format validation is local; no government verification is performed.</Copy><Form fields={[field("gstin", "GSTIN"), field("legalName"), field("effectiveFrom", "Effective from (YYYY-MM-DD)"), field("effectiveTo", "Effective to (optional YYYY-MM-DD)")]}
    initial={{ effectiveFrom: new Date().toISOString().slice(0, 10), effectiveTo: "" }} label="Save demo registration" submit={(values) => { localTaxAdapter.create(taxSchema.parse(values)); router.replace("/tax"); }} /></Panel>;
  if (row) return <><Panel title={row.legalName} caption={row.gstin} action={<Status value={row.simulatedStatus} />}><Facts items={[{ label: "State code", value: row.stateCode }, { label: "Effective from", value: row.effectiveFrom }, { label: "Effective to", value: row.effectiveTo || "Present" }]} /></Panel>
    <Panel title="Branch assignments" caption={`${row.mappedBranchIds.length} assigned`}>{db.branches.map((branch) => {
      const assigned = row.mappedBranchIds.includes(branch.id);
      return <Actions key={branch.id}><Copy>{branch.name} · {assigned ? "Assigned" : "Not assigned"}</Copy><Button label={`${assigned ? "Remove" : "Assign"} ${branch.name}`} onPress={() => void run(() => localTaxAdapter.map(row.id, branch.id, !assigned))} /></Actions>;
    })}{feedback}</Panel></>;
  if (id) return <Missing />;
  return <Panel title="GST registrations" caption={`${db.gstRegistrations.length} local registrations`} action={<Button primary icon={Plus} label="Add GST registration" href={create("tax")} />}><Rows rows={db.gstRegistrations.map((entry) => ({ id: entry.id, title: entry.legalName, sub: `${entry.gstin} · ${entry.mappedBranchIds.length} branches`, status: entry.simulatedStatus, icon: ClipboardList }))} href={(key) => detail("tax", key)} /></Panel>;
}
