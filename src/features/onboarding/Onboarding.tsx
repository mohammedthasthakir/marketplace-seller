import { useState } from "react";
import { router, type Href } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import { FileCheck2, Upload } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { localOnboardingAdapter as adapter, onboardingAddressSchema, onboardingBankSchema, onboardingBusinessSchema, onboardingGstSchema } from "../../adapters/local/onboarding";
import { useMockStore } from "../../adapters/local/store";
import { Actions, Button, Confirm, Copy, Disclosure, Facts, Form, Panel, Rows, Select, Status, Tag, field, human, multi, opts, useFeedback } from "../../components/ui/demo";
import { EntryFrame } from "../auth/Auth";
import { bankFields } from "../workspace/Finance";
import { OnboardingStepper } from "./OnboardingStepper";
import { palette as p, typefaces as f } from "../../theme/tokens";

const steps = [
  ["/business-details", "Business details"],
  ["/business-lines", "Business lines"],
  ["/gst", "GST declaration"],
  ["/business-address", "Business address"],
  ["/bank-details", "Payout details"],
  ["/kyc", "KYC checklist"],
  ["/agreement", "Seller agreement"],
  ["/review", "Review application"],
  ["/status", "Application status"],
] as const;
export type MockStep = typeof steps[number][0];
const addressFields = [field("addressLine1", "Street address and branch location"), field("locality"), field("city"), field("state"), field("postalCode", "PIN code")];
const legalTypes = ["INDIVIDUAL", "SOLE_PROPRIETORSHIP", "PARTNERSHIP", "LIMITED_LIABILITY_PARTNERSHIP", "PRIVATE_LIMITED", "PUBLIC_LIMITED", "OTHER"] as const;
const businessFields = [
  field("businessName", undefined, undefined, undefined, "Business identity"),
  field("displayName", undefined, undefined, undefined, "Business identity"),
  field("legalBusinessName", undefined, undefined, undefined, "Business identity"),
  field("legalType", "Legal type", opts(legalTypes), undefined, "Business identity"),
  field("businessEmail", undefined, undefined, undefined, "Contact details"),
  field("businessPhone", undefined, undefined, undefined, "Contact details"),
  field("websiteUrl", "Website (optional)", undefined, undefined, "Contact details"),
];

export function MockOnboarding({ step }: { step: MockStep }) {
  const { db, hydrated, auth, offlineSimulated } = useMockStore();
  const draft = db.onboarding;
  const index = steps.findIndex(([href]) => href === step);
  const previous = steps[index - 1]?.[0];
  const next = steps[index + 1]?.[0];
  const goNext = () => next && router.push(next);
  const [preview, setPreview] = useState(false);
  const { run, feedback } = useFeedback();
  const blockers = adapter.getBlockers();
  const isDraft = draft.status === "DRAFT";
  return <EntryFrame title={steps[index][1]} intro="Use fictional details only. Nothing leaves this device.">
    {!hydrated ? <Copy>Restoring local application…</Copy> : offlineSimulated ? <Panel title="Simulated offline"><Button label="Reconnect in settings" href="/settings" /></Panel> : !auth.applicantVerified && step !== "/status" ? <Panel title="Verify your demo phone first"><Button href="/apply" label="Start demo phone verification" /></Panel> :
    <><Panel>
      <OnboardingStepper steps={steps.map(([path, title]) => ({ path, title }))} current={index} />
      <View style={styles.statusLine}><Copy>{draft.applicationId}</Copy><Status value={draft.status} /></View>
      {step === "/status" ? <>
        <Facts items={[{ label: "Business", value: draft.businessName || "New demo seller" }, { label: "Application", value: isDraft ? "Draft saved" : `Submitted ${draft.submittedAt?.slice(0, 10) ?? "—"}` }]} />
        <Actions>{isDraft ? <Button primary label="Continue application" href="/business-details" /> : <Button label="Open demo workspace" href="/dashboard" />}
          {draft.status === "SUBMITTED_UNDER_DEMO_REVIEW" ? <><Button label="Simulate approval" onPress={() => void run(() => adapter.setSimulatedStatus("SIMULATED_APPROVED"))} /><Button label="Simulate rejection" onPress={() => void run(() => adapter.setSimulatedStatus("SIMULATED_REJECTED"))} /></> : null}
          {draft.status === "SIMULATED_REJECTED" ? <Button label="Reopen draft" onPress={() => void run(() => adapter.setSimulatedStatus("DRAFT"))} /> : null}
          {draft.status === "SIMULATED_APPROVED" ? <Button label="Simulate account activation" href="/activation" /> : null}</Actions>
      </> : !isDraft ? <Actions><Button label="View application status" href="/status" /></Actions> : <>
        {step === "/business-details" ? <>
          <View style={styles.sectionHeading}>
            <View style={styles.headingCopy}><Text style={styles.sectionTitle}>Business information</Text><Text style={styles.sectionSubtitle}>Enter fictional details for this demo seller account.</Text></View>
            <Text style={styles.required}>* Required</Text>
          </View>
          <Form fields={businessFields} initial={draft} label="Save and continue" submit={(values) => { adapter.saveBusinessDetails(onboardingBusinessSchema.parse(values)); goNext(); }} />
        </> : null}
        {step === "/business-lines" ? <BusinessLines initial={draft.businessLineCodes.join(",")} next={goNext} /> : null}
        {step === "/gst" ? <Form fields={[field("gstDeclaration", "GST declaration", opts(["REGISTERED", "EXEMPT", "NOT_REGISTERED"])), field("gstin", "Demo GSTIN (required if registered)")]} initial={draft} label="Save and continue" submit={(values) => { adapter.saveGst(onboardingGstSchema.parse(values)); goNext(); }} /> : null}
        {step === "/business-address" ? <Form fields={addressFields} initial={draft} label="Save and continue" submit={(values) => { adapter.saveAddress(onboardingAddressSchema.parse(values)); goNext(); }} /> : null}
        {step === "/bank-details" ? <><Copy>Use a fictional beneficiary and masked account number. Do not enter full account digits.</Copy><Form fields={bankFields} initial={draft} label="Save and continue" submit={(values) => { adapter.saveBank(onboardingBankSchema.parse(values)); goNext(); }} /></> : null}
        {step === "/kyc" ? <>{draft.kycDocuments.map((doc) => <Panel key={doc.requirementId} title={doc.name} caption={doc.required ? "Required" : "Optional"} action={<Status value={doc.status} />}>{doc.fileName ? <Copy>{doc.fileName}</Copy> : null}
          <Actions><Button icon={FileCheck2} label={`Use sample ${doc.name}`} onPress={() => void run(() => adapter.simulateKycUpload(doc.requirementId, `demo-${doc.code.toLowerCase()}.pdf`))} /><Button icon={Upload} label={`Choose demo file for ${doc.name}`} onPress={() => void run(async () => {
            const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: false, type: ["application/pdf", "image/*"] });
            if (!result.canceled && result.assets[0]) adapter.simulateKycUpload(doc.requirementId, result.assets[0].name);
          }, "")} /></Actions>
        </Panel>)}<Copy>Only file names are saved. Files are not uploaded.</Copy><Actions><Button label="Continue to agreement" primary href="/agreement" /></Actions></> : null}
        {step === "/agreement" ? <><Actions><Button label={preview ? "Hide demo agreement" : "Preview demo agreement"} onPress={() => void run(() => { adapter.markAgreementViewed(); setPreview(!preview); }, "")} /></Actions>
          {preview ? <Panel title="Demo seller agreement"><Copy>This fictional agreement explains how listings, inventory, fulfilment and payouts appear in this simulated seller workspace. It creates no legal or financial obligation and publishes no records.</Copy></Panel> : null}
          {draft.agreementAccepted ? <Copy>Agreement accepted locally on {draft.agreementAcceptedAt?.slice(0, 10)}.</Copy> : preview ? <Confirm label="Accept demo agreement" message="Confirm you have read the demo agreement and want to record your acceptance locally." action={() => adapter.acceptAgreement()} /> : null}
          {draft.agreementAccepted ? <Actions><Button primary label="Review application" href="/review" /></Actions> : null}</> : null}
        {step === "/review" ? <><Facts items={[{ label: "Legal business", value: draft.legalBusinessName || "—" }, { label: "GST", value: `${human(draft.gstDeclaration)} ${draft.gstin}` }, { label: "Payout account", value: draft.maskedAccountNumber || "—" }]} />
          <Disclosure label="Business contact and address"><Copy>{human(draft.legalType)} · {draft.businessEmail}</Copy><Copy>{draft.addressLine1}, {draft.city} {draft.postalCode}</Copy></Disclosure>
          {blockers.length ? <><Actions><Tag tone="warning">{blockers.length} items to complete</Tag></Actions>{blockers.map((blocker) => <Copy key={blocker}>{blocker}</Copy>)}</> : null}
          {!blockers.length ? <Confirm label="Submit demo application" message="Submit for simulated review? No records are sent to Partlane." action={() => { adapter.submitApplication(); router.replace("/status"); }} /> : null}
          <Disclosure label="Review individual steps"><Rows rows={steps.slice(0, -2).map(([id, title]) => ({ id, title, icon: FileCheck2 }))} href={(id) => id as Href} /></Disclosure>
        </> : null}
      </>}
      {feedback}
    </Panel><Actions>{previous ? <Button label="Previous step" href={previous as Href} /> : null}{step !== "/status" ? <Button label="Application status" href="/status" /> : null}</Actions></>}
  </EntryFrame>;
}
function BusinessLines({ initial, next }: { initial: string; next: () => void }) {
  const { db } = useMockStore();
  const [selection, setSelection] = useState(initial);
  const { run, feedback } = useFeedback();
  return <><Select label="Business categories and lines" value={selection} change={setSelection} multiple options={db.businessLines.map((item) => ({ label: item.name, value: item.code }))} />
    <Actions><Button label="Save and continue" primary onPress={() => void run(() => { adapter.saveBusinessLines(multi(selection)); next(); }, "")} /></Actions>{feedback}</>;
}
const styles = StyleSheet.create({
  statusLine: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 },
  sectionHeading: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: p.border },
  headingCopy: { flex: 1, gap: 4 },
  sectionTitle: { color: p.ink, fontFamily: f.bold, fontSize: 18, lineHeight: 24 },
  sectionSubtitle: { color: p.secondary, fontFamily: f.regular, fontSize: 13, lineHeight: 19 },
  required: { color: p.blue, backgroundColor: p.blueSoft, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 5, fontFamily: f.semibold, fontSize: 11 },
});
