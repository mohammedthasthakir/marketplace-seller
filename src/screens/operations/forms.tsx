import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { offerCreate, payoutCreate, returnInspection, shipmentCreate, stockChange, taxCreate } from "../../api/workspace";
import { branchCreate, conversationCreate, profileUpdate, staffInvite } from "../../api/operations";
import { Action, Field, Notice } from "../Entry";

const required = z.string().trim().min(1, "This field is required.");
const reference = z.uuid("Enter the record UUID supplied by Partlane.");
const whole = z.number().int().nonnegative();
const singleReturn = z.object({ returnRequestItemId: reference, receivedQuantity: whole, refundableQuantity: whole, restockableQuantity: whole });
const forms = {
  offer: { title: "Offer details", fields: [["productId", "Master product ID"], ["sellerSku", "Seller SKU"], ["price", "Price", "number"], ["returnWindowDays", "Return window (days)", "number"], ["replacementWindowDays", "Replacement window (days)", "number"], ["warrantyMonths", "Warranty (months)", "number"]], validate: (values: Record<string, unknown>) => offerCreate.safeParse({ ...values, afterSalesPolicy: values }) },
  branch: { title: "Branch details", fields: [["name", "Branch name"], ["addressLine1", "Street address"], ["city", "City"], ["state", "State"], ["postalCode", "Postal code"]], schema: branchCreate },
  stock: { title: "Stock adjustment", fields: [["quantityChange", "Signed quantity change", "number"], ["reason", "Reason"]], validate: (values: Record<string, unknown>) => stockChange.safeParse({ ...values, movementType: "MANUAL_ADJUSTMENT" }) },
  invite: { title: "Invite seller staff", fields: [["phone", "10-digit Indian mobile number"]], validate: (values: Record<string, unknown>) => staffInvite.safeParse({ ...values, roleCode: "SELLER_STAFF" }) },
  rejection: { title: "Order rejection", fields: [["reasonDetails", "Reason (optional)"]], schema: z.object({ reasonDetails: z.union([z.literal(""), z.string().trim().min(10).max(1000)]) }) },
  shipment: { title: "Shipment request", fields: [["orderItemId", "Order item ID"], ["quantity", "Quantity", "number"], ["weightKg", "Weight (kg)", "number"], ["lengthCm", "Length (cm)", "number"], ["breadthCm", "Breadth (cm)", "number"], ["heightCm", "Height (cm)", "number"]], validate: ({ orderItemId, quantity, ...dimensions }: Record<string, unknown>) => shipmentCreate.safeParse({ ...dimensions, items: [{ orderItemId, quantity }] }) },
  inspection: { title: "Return inspection", fields: [["returnRequestItemId", "Return item ID"], ["receivedQuantity", "Received units", "number"], ["refundableQuantity", "Refundable units", "number"], ["restockableQuantity", "Restockable units", "number"]], validate: (values: Record<string, unknown>) => { const parsed = singleReturn.safeParse(values); return parsed.success ? returnInspection.safeParse({ items: [parsed.data] }) : parsed; } },
  payout: { title: "Payout profile", fields: [["providerCode", "Provider code"], ["beneficiaryReference", "Beneficiary reference"]], schema: payoutCreate },
  tax: { title: "GST registration", fields: [["gstin", "GSTIN"], ["effectiveFrom", "Effective from (YYYY-MM-DD)"], ["effectiveTo", "Effective until (optional)"]], validate: (values: Record<string, unknown>) => taxCreate.safeParse({ ...values, effectiveTo: values.effectiveTo || undefined }) },
  conversation: { title: "New support conversation", fields: [["subject", "Subject"], ["message", "Message"]], schema: conversationCreate },
  reply: { title: "Reply to support", fields: [["message", "Message"]], schema: z.object({ message: required }) },
  profile: { title: "Business contact details", fields: [["displayName", "Display name"], ["businessEmail", "Business email"], ["businessPhone", "10-digit business phone"], ["websiteUrl", "Website URL"]],
    validate: (values: Record<string, unknown>) => profileUpdate.safeParse(Object.fromEntries(Object.entries(values).filter(([, value]) => value !== ""))) },
} as const;

export type DraftKey = keyof typeof forms;

export function validateDraft(draft: DraftKey, input: Record<string, string>) {
  const config = forms[draft];
  const values = Object.fromEntries(config.fields.map(([key, , type]) => {
    const value = (input[key] ?? "").trim();
    return [key, type === "number" ? value ? (/^[+-]?\d+(?:\.\d+)?$/.test(value) ? Number(value) : NaN) : undefined : value];
  }));
  return "validate" in config ? config.validate(values) : config.schema.safeParse(values);
}

export function OperationForms({ draft }: { draft: DraftKey }) {
  const config = forms[draft];
  const [editing, setEditing] = useState(false);
  const [validation, setValidation] = useState<string>();
  const form = useForm<Record<string, string>>({ defaultValues: Object.fromEntries(config.fields.map(([key]) => [key, ""])) });
  return <View style={styles.card}>
    <Text accessibilityRole="header" style={styles.title}>{config.title}</Text>
    {!editing ? <Action label="Open local draft form" secondary onPress={() => setEditing(true)} /> : <>
      <Notice text="Entries stay on this screen and are not saved or sent to the API. Do not enter real customer or banking information." />
      <View style={styles.columns}>{config.fields.map(([key, label, kind]) => <View key={key} style={styles.field}>
        <Field name={key} label={label} control={form.control} keyboardType={kind === "number" && key !== "quantityChange" ? "decimal-pad" : "default"}
          onChange={() => setValidation(undefined)} />
      </View>)}</View>
      <Action label="Validate entries" onPress={form.handleSubmit((values) => {
        const result = validateDraft(draft, values);
        setValidation(result.success ? "Entries pass local validation. Nothing was submitted." : result.error.issues.map((issue) => `${issue.path.length ? `${issue.path.join(".")}: ` : ""}${issue.message}`).join("\n"));
      })} />
      {validation ? <Notice text={validation} /> : null}
      <Action label="Discard local entries" secondary onPress={() => { form.reset(); setValidation(undefined); setEditing(false); }} />
    </>}
  </View>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: "#fff", borderColor: "#dbe5ef", borderWidth: 1, borderRadius: 14, gap: 12, padding: 16 },
  title: { color: "#092f62", fontFamily: "Inter_800ExtraBold", fontSize: 17 },
  columns: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  field: { flexGrow: 1, flexBasis: 240, minWidth: 0 },
});
