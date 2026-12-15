import { useState } from "react";
import { router } from "expo-router";
import { Clock3, Plus, RotateCcw, Search, Truck } from "lucide-react-native";
import { localOrdersAdapter } from "../../adapters/local/orders";
import { localReturnsAdapter } from "../../adapters/local/returns";
import { localShipmentsAdapter, packageSchema } from "../../adapters/local/shipments";
import { useMockStore } from "../../adapters/local/store";
import { Actions, Button, Copy, Disclosure, Facts, FieldCell, FieldGrid, Form, Input, Panel, Rows, Select, Status, field, num, number, opts, human, useFeedback } from "../../components/ui/demo";
import { PartThumbnail } from "../../components/ui/illustrations";
import { formatInr, formatShortDate, type TimelineEvent, type ReturnRecord, type ProductRecord, type CategoryRecord } from "../../mocks/factories";
import { BranchSelect } from "../dashboard/Dashboard";
import { Missing } from "./Merchandise";
import { create, detail } from "./navigation";

const amount = formatInr;
export function Timeline({ entries }: { entries: TimelineEvent[] }) {
  return <Panel title="Activity" caption={`${entries.length} updates`}><Disclosure label="View timeline"><Rows rows={[...entries].reverse().map((event) => ({ id: event.id, title: human(event.status), sub: `${formatShortDate(event.at)} · ${event.actor} · ${event.note}`, icon: Clock3 }))} /></Disclosure></Panel>;
}
function orderThumbnail(products: ProductRecord[], categories: CategoryRecord[], productId?: string) {
  const product = products.find((item) => item.id === productId);
  return <PartThumbnail uri={product?.imageUri} category={categories.find((item) => item.id === product?.categoryId)?.code} />;
}

export function Orders({ id }: { id?: string }) {
  const { db, activeBranchId } = useMockStore();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const { run, feedback } = useFeedback();
  const row = db.orders.find((entry) => entry.id === id);
  if (row) {
    const actions = localOrdersAdapter.actions(row.status);
    const shipment = db.shipments.find((item) => item.orderId === row.id);
    return <>
      <Panel title={row.orderNumber} caption={formatShortDate(row.createdAt)} action={<Status value={row.status} />}><Facts items={[{ label: "Order total", value: amount(row.grandTotal) }, { label: "Payment", value: human(row.paymentStatus) }, { label: "Workshop", value: row.customerWorkshop }]} />
        <Disclosure label="Delivery and payment details"><Copy>{row.customerName} · {row.customerPhoneMasked}</Copy><Copy>{row.deliveryAddress}, {row.deliveryCity} {row.deliveryPostalCode}</Copy><Copy>Branch: {db.branches.find((entry) => entry.id === row.branchId)?.name}</Copy>
          <Facts items={[{ label: "Subtotal", value: amount(row.subtotal) }, { label: "Discount", value: amount(row.discountTotal) }, { label: "GST", value: amount(row.taxTotal) }, { label: "Delivery", value: amount(row.deliveryFee) }]} /></Disclosure>
        {row.rejectionReason ? <Copy>Rejection reason: {row.rejectionReason}</Copy> : null}
      </Panel>
      {actions.length || shipment ? <Panel title="Fulfilment actions">
        <Actions>{actions.filter((action) => action !== "reject" && action !== "pack").map((action) => <Button key={action} primary label={action === "process" ? "Start processing" : action === "ready" ? "Mark ready for pickup" : "Accept order"} onPress={() => void run(() => localOrdersAdapter.transition(row.id, action))} />)}
          {shipment ? <Button label={`Open shipment ${shipment.shipmentNumber}`} href={detail("shipments", shipment.id)} /> : null}</Actions>{feedback}
        {actions.includes("reject") ? <Disclosure label="Reject order"><Form fields={[field("reason", "Rejection reason")]} label="Confirm rejection" submit={(values) => localOrdersAdapter.transition(row.id, "reject", { reason: values.reason })} /></Disclosure> : null}
        {actions.includes("pack") ? <Form key={row.id} fields={row.items.map((item) => num(item.id, `${item.sellerSku}: packed units (max ${item.acceptedQuantity})`))}
          initial={Object.fromEntries(row.items.map((item) => [item.id, item.acceptedQuantity]))} label="Confirm packing" submit={(values) => localOrdersAdapter.transition(row.id, "pack", { quantities: Object.fromEntries(row.items.map((item) => [item.id, number(values[item.id])])) })} /> : null}
      </Panel> : null}
      <Panel title="Order items"><Rows rows={row.items.map((item) => ({ id: item.id, title: item.productName, sub: `${item.sellerSku} · ${item.orderedQuantity} ordered · ${item.acceptedQuantity} accepted · ${item.fulfilledQuantity} packed · ${amount(item.unitPrice)} per unit`, value: amount(item.lineTotal), thumbnail: orderThumbnail(db.products, db.categories, item.productId) }))} /></Panel>
      {row.status === "READY_FOR_PICKUP" && !shipment ? <Panel title="Create a demo shipment"><PackageForm orderId={row.id} /></Panel> : null}
      {row.changeRequests.length ? <Panel title="Change requests"><Rows rows={row.changeRequests.map((request) => ({ id: request.id, title: request.reason, status: request.status, sub: request.proposedItems.map((entry) => `${row.items.find((item) => item.id === entry.orderItemId)?.sellerSku ?? "Item"}: ${entry.proposedQuantity}`).join(", ") }))} /></Panel> : null}
      <Timeline entries={row.timeline} />
    </>;
  }
  if (id) return <Missing />;
  const rows = db.orders.filter((entry) => (!activeBranchId || entry.branchId === activeBranchId) && (!status || entry.status === status) && `${entry.orderNumber} ${entry.customerName} ${entry.customerWorkshop}`.toLowerCase().includes(search.trim().toLowerCase()));
  return <Panel title={`${rows.length} orders`}>
    <Input icon={Search} label="Search orders" placeholder="Order number, customer or workshop" value={search} onChangeText={setSearch} />
    <FieldGrid><FieldCell><BranchSelect /></FieldCell><FieldCell><Select label="Order status" value={status} change={setStatus} options={[{ value: "", label: "All statuses" }, ...opts([...new Set(db.orders.map((entry) => entry.status))])]} /></FieldCell></FieldGrid>
    <Rows key={`${search}:${status}:${activeBranchId}`} rows={rows.map((entry) => ({ id: entry.id, title: entry.orderNumber, sub: `${entry.customerWorkshop} · ${formatShortDate(entry.createdAt)}`, value: amount(entry.grandTotal), status: entry.status, thumbnail: orderThumbnail(db.products, db.categories, entry.items[0]?.productId) }))} href={(key) => detail("orders", key)} />
  </Panel>;
}

function PackageForm({ orderId }: { orderId?: string }) {
  const { db } = useMockStore();
  const candidates = db.orders.filter((entry) => entry.status === "READY_FOR_PICKUP" && !db.shipments.some((row) => row.orderId === entry.id));
  const branch = db.branches.find((item) => item.id === db.orders.find((row) => row.id === orderId)?.branchId);
  return <Form fields={[...(!orderId ? [field("orderId", "Order ready for pickup", candidates.map((entry) => ({ value: entry.id, label: entry.orderNumber })))] : []),
    num("weightKg", "Weight (kg)"), num("lengthCm", "Length (cm)"), num("breadthCm", "Breadth (cm)"), num("heightCm", "Height (cm)")]}
    initial={{ weightKg: branch?.defaultPackageWeightKg ?? 1, lengthCm: branch?.defaultPackageLengthCm ?? 20, breadthCm: branch?.defaultPackageBreadthCm ?? 15, heightCm: branch?.defaultPackageHeightCm ?? 10 }}
    label="Create simulated shipment" submit={(values) => {
      const row = localShipmentsAdapter.create(orderId ?? values.orderId, packageSchema.parse({ weightKg: number(values.weightKg), lengthCm: number(values.lengthCm), breadthCm: number(values.breadthCm), heightCm: number(values.heightCm) }));
      router.replace(detail("shipments", row.id));
    }} />;
}

export function Shipments({ id }: { id?: string }) {
  const { db, activeBranchId } = useMockStore();
  const [status, setStatus] = useState("");
  const { run, feedback } = useFeedback();
  const row = db.shipments.find((entry) => entry.id === id);
  if (id === "new") return <Panel title="New shipment"><Copy>Simulated courier operations only. No pickup will be requested.</Copy><PackageForm /></Panel>;
  if (row) {
    const booking = row.status === "PENDING" || row.status === "BOOKING_FAILED";
    return <><Panel title={row.shipmentNumber} caption={row.simulatedCarrier} action={<Status value={row.status} />}><Facts items={[{ label: "Tracking", value: row.trackingNumber || "Pending" }, { label: "Est. pickup", value: formatShortDate(row.estimatedPickupAt) }, { label: "Est. delivery", value: formatShortDate(row.estimatedDeliveryAt) }]} />{row.failureReason ? <Copy>{row.failureReason}</Copy> : null}
      <Actions><Button label={`View order ${row.orderNumber}`} href={detail("orders", row.orderId)} />
        {row.status !== "DELIVERED" ? <Button primary label={booking ? "Simulate booking" : row.status === "BOOKING_REQUESTED" ? "Simulate pickup" : row.status === "PICKED_UP" ? "Simulate dispatch" : "Simulate delivery"} onPress={() => void run(() => localShipmentsAdapter.advance(row.id))} /> : null}
        {booking ? <Button label="Simulate booking failure" onPress={() => void run(() => localShipmentsAdapter.advance(row.id, true), "Simulated courier booking failed." )} /> : null}</Actions><Disclosure label="Package dimensions"><Copy>{row.weightKg} kg · {row.lengthCm} × {row.breadthCm} × {row.heightCm} cm</Copy></Disclosure>{feedback}
    </Panel><Panel title="Packaged items"><Rows rows={row.items.map((entry) => ({ id: entry.orderItemId, title: entry.productName, value: `${entry.quantity} units` }))} /></Panel><Timeline entries={row.timeline} /></>;
  }
  if (id) return <Missing />;
  const rows = db.shipments.filter((entry) => (!activeBranchId || entry.branchId === activeBranchId) && (!status || entry.status === status));
  return <Panel title={`${rows.length} shipments`} action={<Button label="Create shipment" href={create("shipments")} primary icon={Plus} />}>
    <FieldGrid><FieldCell><BranchSelect /></FieldCell><FieldCell><Select label="Shipment status" value={status} change={setStatus} options={[{ value: "", label: "All statuses" }, ...opts([...new Set(db.shipments.map((entry) => entry.status))])]} /></FieldCell></FieldGrid>
    <Rows rows={rows.map((entry) => ({ id: entry.id, title: entry.shipmentNumber, sub: `${entry.orderNumber} · ${entry.trackingNumber || "Tracking pending"}`, status: entry.status, icon: Truck }))} href={(key) => detail("shipments", key)} />
  </Panel>;
}

export function Returns({ id }: { id?: string }) {
  const { db, activeBranchId } = useMockStore();
  const [status, setStatus] = useState("");
  const { run, feedback } = useFeedback();
  const row = db.returns.find((entry) => entry.id === id);
  if (row) return <><Panel title={row.returnNumber} caption={row.customerName} action={<Status value={row.status} />}><Copy>{row.reason}</Copy><Facts items={[{ label: "Estimated refund", value: amount(row.estimatedRefundAmount) }, { label: "Refund status", value: human(row.simulatedRefundStatus) }]} />{row.decisionReason ? <Copy>{row.decisionReason}</Copy> : null}<Actions><Button label={`View order ${row.orderNumber}`} href={detail("orders", row.orderId)} /></Actions></Panel>
    <Panel title="Requested items"><Rows rows={row.items.map((entry) => ({ id: entry.id, title: entry.productName, sub: `${entry.sellerSku} · ${entry.requestedQuantity} requested · ${entry.approvedQuantity ?? "—"} approved · ${entry.receivedQuantity ?? "—"} received · ${entry.refundableQuantity ?? "—"} refundable · ${entry.restockableQuantity ?? "—"} restockable${entry.inspectionNote ? ` · ${entry.inspectionNote}` : ""}` }))} /></Panel>
    {row.status === "REQUESTED" || row.status === "APPROVED" ? <ReturnAction key={`${row.id}:${row.status}`} row={row} /> : null}
    {row.simulatedRefundStatus === "SIMULATED_PENDING" && row.status === "INSPECTED" ? <Panel title="Refund simulation"><Copy>Inspection is complete. This action does not transfer money.</Copy><Actions><Button label="Simulate refund" onPress={() => void run(() => localReturnsAdapter.update(row.id, "refund"))} /></Actions>{feedback}</Panel> : null}
    <Timeline entries={row.timeline} /></>;
  if (id) return <Missing />;
  const rows = db.returns.filter((entry) => (!activeBranchId || entry.branchId === activeBranchId) && (!status || entry.status === status));
  return <Panel title={`${rows.length} returns`}><FieldGrid><FieldCell><BranchSelect /></FieldCell><FieldCell><Select label="Return status" value={status} change={setStatus} options={[{ value: "", label: "All statuses" }, ...opts([...new Set(db.returns.map((entry) => entry.status))])]} /></FieldCell></FieldGrid>
    <Rows key={`${activeBranchId}:${status}`} rows={rows.map((entry) => ({ id: entry.id, title: entry.returnNumber, sub: `${entry.orderNumber} · ${entry.reason}`, status: entry.status, icon: RotateCcw }))} href={(key) => detail("returns", key)} /></Panel>;
}
function ReturnAction({ row }: { row: ReturnRecord }) {
  const [reject, setReject] = useState(false);
  if (row.status === "REQUESTED") return <Panel title="Review request"><Actions><Button label="Approve quantities" selected={!reject} onPress={() => setReject(false)} /><Button label="Reject with reason" selected={reject} onPress={() => setReject(true)} /></Actions>
    {reject ? <Form key="reject" fields={[field("reason")]} label="Reject return" submit={(values) => localReturnsAdapter.update(row.id, "reject", { reason: values.reason })} /> :
      <Form key="approve" fields={row.items.map((item) => num(item.id, `${item.sellerSku}: approved units (max ${item.requestedQuantity})`))} initial={Object.fromEntries(row.items.map((item) => [item.id, item.requestedQuantity]))}
        label="Approve return" submit={(values) => localReturnsAdapter.update(row.id, "approve", { approval: Object.fromEntries(row.items.map((item) => [item.id, number(values[item.id])])) })} />}
  </Panel>;
  return <Panel title="Inspect received items"><Copy>Quantities cannot exceed the approved or received units. Restockable units update branch inventory. Inspection does not issue a refund.</Copy>
    <Form fields={row.items.flatMap((item) => [num(`${item.id}-received`, `${item.sellerSku}: received (max ${item.approvedQuantity ?? 0})`), num(`${item.id}-refundable`, `${item.sellerSku}: refundable`), num(`${item.id}-restockable`, `${item.sellerSku}: restockable`), field(`${item.id}-note`, `${item.sellerSku}: inspection note`)] as const)}
      initial={Object.fromEntries(row.items.flatMap((item) => [[`${item.id}-received`, item.approvedQuantity ?? 0], [`${item.id}-refundable`, item.approvedQuantity ?? 0], [`${item.id}-restockable`, 0]]))}
      label="Record inspection" submit={(values) => localReturnsAdapter.update(row.id, "inspect", { inspection: Object.fromEntries(row.items.map((item) => [item.id, {
        received: number(values[`${item.id}-received`]), refundable: number(values[`${item.id}-refundable`]), restockable: number(values[`${item.id}-restockable`]), note: values[`${item.id}-note`] ?? "",
      }])) })} />
  </Panel>;
}
