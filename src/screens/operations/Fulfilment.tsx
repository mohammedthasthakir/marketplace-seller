import { useRef, useState } from "react";
import { z } from "zod";
import { ApiError } from "../../api/client";
import { at, decimalInput, integer, integerInput, newIntentKey, order, orderPage, read, reason, returnRecord, shipment, uncertain, write } from "../../api/liveOperations";
import { rejectionIntent, sellerWrites } from "../../api/workspace";
import { TextInput, View } from "react-native";
import { Button, Card, Chip, Copy, Nav } from "./Workspace";
import { Confirm, LiveForm, Pages, Records, Result, useLive } from "./liveUi";

const orders = "/seller/orders";
const returns = "/seller/returns";
const fail = (message: string): never => { throw new ApiError(message); };
export function Orders({ id }: { id?: string }) {
  return id ? <OrderDetail id={id} /> : <OrdersList />;
}
function OrdersList() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>();
  const query = useLive(["orders", page, status], (signal) => read(orders, orderPage, signal, { page, status }));
  return <Card title="Seller orders">
    <View accessibilityRole="radiogroup" accessibilityLabel="Order status" style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {([undefined, "PENDING_SELLER_ACCEPTANCE", "ACCEPTED", "PROCESSING", "PACKED", "READY_FOR_PICKUP",
        "PARTIALLY_FULFILLED", "SHIPPED", "DELIVERED", "COMPLETED", "REJECTED", "CANCELLED", "EXPIRED"]).map((value) =>
        <Chip key={value ?? "all"} active={status === value} label={value?.toLowerCase().replaceAll("_", " ") ?? "All statuses"}
          onPress={() => { setStatus(value); setPage(1); }} />)}
    </View>
    <TextInput accessibilityLabel="Search order numbers on this page" placeholder="Search order numbers on this page" placeholderTextColor="#465770"
      style={{ minHeight: 48, borderWidth: 1, borderColor: "#7989a0", padding: 10, borderRadius: 8, fontSize: 16 }}
      value={search} onChangeText={setSearch} />
    {search && <Button label="Clear page search" action={() => setSearch("")} />}
    <Result query={query}>{(data) => <>
      <Records rows={data.data.filter((row) => row.orderNumber.toLowerCase().includes(search.trim().toLowerCase()))} empty="No matching orders on this page.">
        {(row) => <Nav key={row.id} to={{ pathname: "/orders/[orderId]", params: { orderId: row.id } }}
          label={`${row.orderNumber} · ${row.status} · ${row.currency} ${row.grandTotal}`} light />}
      </Records>
      <Pages page={page} total={data.pagination.totalPages} select={setPage} />
    </>}</Result>
  </Card>;
}
function OrderDetail({ id }: { id: string }) {
  const path = at(orders, id);
  const query = useLive(["orders", id], (signal) => read(path, order, signal));
  const rejection = useRef<ReturnType<typeof rejectionIntent> | undefined>(undefined);
  const [needsReview, setNeedsReview] = useState(false);
  async function reconcile(task: () => Promise<unknown>, expected?: (value: z.infer<typeof order>) => boolean, retrySameIntent = false) {
    try { await task(); }
    catch (error) {
      if (!(error instanceof ApiError) || !uncertain(error)) throw error;
      setNeedsReview(true);
      const latest = await query.refetch();
      if (latest.data && !latest.isError && expected?.(latest.data)) { setNeedsReview(false); return; }
      if (retrySameIntent && latest.data?.status === "PENDING_SELLER_ACCEPTANCE" && !latest.isError) setNeedsReview(false);
      throw new ApiError(retrySameIntent
        ? "Rejection was not confirmed. If available, retry with the exact same reason to reuse the original request key."
        : "The server did not confirm the change. Review the refreshed record and shipment list before any new action.");
    }
  }
  return <Result query={query}>{(row) => <>
    <Card title={row.orderNumber}>
      <Copy>{row.status} · {row.paymentStatus} · {row.currency} {row.grandTotal}</Copy>
      {row.acceptanceDeadline ? <Copy>Seller acceptance deadline: {row.acceptanceDeadline}</Copy> : null}
      {row.subtotal != null && <Copy>Subtotal {row.currency} {row.subtotal} · Tax {row.taxTotal ?? "—"} · Discount {row.discountTotal ?? "—"} · Delivery {row.deliveryFee ?? "—"}</Copy>}
      {row.items.map((item) => <Copy key={item.id}>{item.productName} · Ordered {item.orderedQuantity} · Accepted {item.acceptedQuantity ?? "—"} · Packed {item.fulfilledQuantity}</Copy>)}
      {needsReview && <Button label="Refresh and review order" action={() => void query.refetch()} />}
      {needsReview && <Confirm label="Acknowledge uncertain result" task={async () => {
        const latest = await query.refetch();
        if (latest.isError) throw latest.error;
        setNeedsReview(false);
      }} />}
      {!needsReview && row.status === "PENDING_SELLER_ACCEPTANCE" && row.paymentStatus === "PAID" && <>
        <Confirm label="Accept order" task={() => reconcile(() => write(`${path}/accept`, "POST"), (value) => value.status === "ACCEPTED")} />
        <LiveForm title="Reject order" label="Send rejection" fields={[["reason", "Reason (optional, 10–1,000 characters)"]]} task={async (values) => {
          const input = values.reason.trim() || undefined;
          if (rejection.current && rejection.current.reasonDetails !== input) fail("Retry using the original reason; do not submit a second rejection intent.");
          rejection.current ??= rejectionIntent(newIntentKey(), input);
          try {
            await reconcile(() => sellerWrites.rejectOrder(id, rejection.current!), (value) => value.status === "REJECTED", true);
            rejection.current = undefined;
          } catch (error) {
            if (error instanceof ApiError && error.status && !uncertain(error)) rejection.current = undefined;
            throw error;
          }
        }} />
      </>}
      {!needsReview && row.status === "ACCEPTED" && <>
        <Confirm label="Start processing" task={() => reconcile(() => write(`${path}/processing`, "POST"), (value) => value.status === "PROCESSING")} />
        <LiveForm title="Request reduced quantities" fields={[["reason", "Reason (10–1,000 characters)"], ...row.items.map((item) =>
          [item.id, `${item.productName} · new quantity (leave unchanged blank)`] as const)]}
          label="Request customer approval" task={async (values) => {
            const items = row.items.filter((item) => values[item.id].trim()).map((item) => ({
              orderItemId: item.id, proposedQuantity: integer.max((item.acceptedQuantity ?? item.orderedQuantity) - 1).parse(integerInput(values[item.id])),
            }));
            if (!items.length || items.length > 100) fail("Choose between 1 and 100 changed items.");
            return reconcile(() => write(`${path}/change-requests`, "POST", { items, reason: reason.parse(values.reason) }));
          }} />
      </>}
      {!needsReview && row.status === "PROCESSING" && <LiveForm title="Confirm packed quantities" key={row.items.map((item) => item.fulfilledQuantity).join(",")}
        fields={row.items.map((item) => [item.id, `${item.productName} · packed units`, String(item.fulfilledQuantity)])}
        task={async (values) => {
          if (!row.items.length || row.items.length > 100) fail("Packing requires 1 to 100 order items.");
          const items = row.items.map((item) => ({
            orderItemId: item.id, fulfilledQuantity: integer.min(item.fulfilledQuantity).max(item.acceptedQuantity ?? item.orderedQuantity).parse(integerInput(values[item.id])),
          }));
          return reconcile(() => write(`${path}/packing`, "PUT", { items }), (value) =>
            items.every((item) => value.items.find((next) => next.id === item.orderItemId)?.fulfilledQuantity === item.fulfilledQuantity));
        }} />}
      {!needsReview && row.status === "PACKED" && <Confirm label="Mark ready for pickup"
        task={() => reconcile(() => write(`${path}/ready-for-pickup`, "POST"), (value) => value.status === "READY_FOR_PICKUP")} />}
    </Card>
    <Shipments row={row} locked={needsReview} reconcile={reconcile} />
  </>}</Result>;
}
function Shipments({ row, locked, reconcile }: { row: z.infer<typeof order>; locked: boolean; reconcile: (task: () => Promise<unknown>) => Promise<void> }) {
  const path = `${at(orders, row.id)}/shipments` as const;
  const query = useLive(["orders", row.id, "shipments"], (signal) => read(path, z.object({ shipments: z.array(shipment) }), signal));
  const dimensions = [["weightKg", "Weight (kg)"], ["lengthCm", "Length (cm)"], ["breadthCm", "Breadth (cm)"], ["heightCm", "Height (cm)"]] as const;
  async function ship(task: () => Promise<unknown>) { try { await reconcile(task); } finally { await query.refetch(); } }
  return <Card title="Shipment packages">
    <Result query={query}>{({ shipments }) => <>
      <Records rows={shipments}>{(shipment) => <Card key={shipment.id} title={shipment.shipmentNumber}>
        <Copy>{shipment.status}</Copy>
        {shipment.trackingNumber && <Copy>Tracking reference: {shipment.trackingNumber}</Copy>}
        {shipment.estimatedPickupAt && <Copy>Estimated pickup: {shipment.estimatedPickupAt}</Copy>}
        {shipment.estimatedDeliveryAt && <Copy>Estimated delivery: {shipment.estimatedDeliveryAt}</Copy>}
        {shipment.items?.map((item) => <Copy key={item.id}>{item.orderItem?.productName ?? "Order item"} · {item.quantity} units</Copy>)}
        {shipment.trackingEvents?.map((event) => <Copy key={event.id}>{event.occurredAt} · {event.status}{event.description ? ` · ${event.description}` : ""}</Copy>)}
        {!locked && shipment.status === "PENDING" && <Confirm label="Record booking requested"
          task={() => ship(() => write(`${at(path, shipment.id)}/dispatch`, "PUT", { status: "BOOKING_REQUESTED" }))} />}
      </Card>}</Records>
      {!locked && (row.status === "READY_FOR_PICKUP" || row.status === "PARTIALLY_FULFILLED") && <LiveForm title="Create shipment package"
        fields={[...row.items.filter((item) => item.fulfilledQuantity > 0).map((item) => [item.id, `${item.productName} · units in package`] as const), ...dimensions]}
        task={async (values) => {
          const items = row.items.filter((item) => values[item.id]?.trim()).map((item) => ({
            orderItemId: item.id, quantity: integer.min(1).max(item.fulfilledQuantity).parse(integerInput(values[item.id])),
          }));
          const measures = Object.fromEntries(dimensions.filter(([key]) => values[key].trim()).map(([key]) => [key, decimalInput(values[key])]));
          return ship(() => sellerWrites.requestShipment(row.id, { items, ...measures }));
        }} />}
    </>}</Result>
  </Card>;
}
export function Returns() {
  const [id, setId] = useState<string>();
  const query = useLive(["returns"], (signal) => read(returns, z.array(returnRecord), signal));
  return <Card title={id ? "Selected return" : "Return requests"}>
    {id && <Button label="Back to returns" action={() => setId(undefined)} />}
    <Result query={query}>{(rows) => {
      if (!id) return <Records rows={rows}>{(row) => <Button key={row.id} label={`${row.sellerOrder.orderNumber} · ${row.status}`} action={() => setId(row.id)} />}</Records>;
      const row = rows.find((entry) => entry.id === id);
      if (!row) return <Copy>This return is no longer in the seller list.</Copy>;
      const path = at(returns, row.id);
      const approved = row.items.filter((item) => (item.approvedQuantity ?? 0) > 0);
      return <>
        <Copy>{row.sellerOrder.orderNumber} · {row.status}</Copy>
        {row.items.map((item) => <Copy key={item.id}>{item.orderItem.productName} · Requested {item.requestedQuantity} · Approved {item.approvedQuantity ?? "—"}</Copy>)}
        {row.status === "REQUESTED" && <>
          <LiveForm title="Approve return quantities" fields={[...row.items.map((item) => [item.id, `${item.orderItem.productName} · units to approve`] as const),
            ["decisionReason", "Decision note (optional)"]]} task={async (values) => {
              const items = row.items.map((item) => ({
                returnRequestItemId: item.id, approvedQuantity: integer.min(1).max(Math.min(item.requestedQuantity, item.orderItem.fulfilledQuantity)).parse(integerInput(values[item.id])),
              }));
              if (!items.length) fail("Enter at least one approved quantity.");
              return write(`${path}/approve`, "POST", { items, decisionReason: values.decisionReason.trim() ? reason.parse(values.decisionReason) : undefined });
            }} />
          <LiveForm title="Reject return" fields={[["reason", "Decision reason (10–1,000 characters)"]]} task={async ({ reason: value }) =>
            write(`${path}/reject`, "POST", { reason: reason.parse(value) })} />
        </>}
        {row.status === "APPROVED" && approved.length > 0 && <LiveForm title="Record inspection" fields={approved.flatMap((item) =>
          (["received", "refundable", "restockable", "note"] as const).map((key) => [`${item.id}_${key}`, `${item.orderItem.productName} · ${key}`] as const))}
          task={async (values) => sellerWrites.inspectReturn(row.id, { items: row.items.map((item) => (item.approvedQuantity ?? 0) === 0 ? {
            returnRequestItemId: item.id, receivedQuantity: 0, refundableQuantity: 0, restockableQuantity: 0,
          } : ({
            returnRequestItemId: item.id, receivedQuantity: integer.max(item.approvedQuantity!).parse(integerInput(values[`${item.id}_received`])),
            refundableQuantity: integerInput(values[`${item.id}_refundable`]), restockableQuantity: integerInput(values[`${item.id}_restockable`]),
            inspectionNote: textNote.parse(values[`${item.id}_note`].trim()) || undefined,
          })) })} />}
        <Copy>Inspection records quantities. It does not confirm that a refund has been paid.</Copy>
      </>;
    }}</Result>
  </Card>;
}
const textNote = z.string().max(1000);
