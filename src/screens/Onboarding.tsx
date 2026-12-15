import { useEffect, useRef, useState } from "react";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { StyleSheet, Text, View } from "react-native";
import { getBusinessLines } from "../api/application";
import { getOnboardingSteps, onboardingFormPayload, runOnboardingAction, saveOnboardingForm, type FormStep, type OnboardingSteps } from "../api/onboardingSteps";
import { ApiError } from "../api/client";
import { restoreCustomer, signOut, useAccess } from "../auth";
import { openDocument } from "../adapters/externalViewer";
import { Actions, Button, Confirm, Disclosure, Copy, Form, human, Panel, type FormField } from "../components/ui/demo";
import { Toast } from "../components/ui/Toast";
import { palette as p, typefaces as f } from "../theme/tokens";
import { APP_CONFIG } from "../config/app-config";
import { MockOnboarding, type MockStep } from "../features/onboarding/Onboarding";
import { OnboardingStepper } from "../features/onboarding/OnboardingStepper";
import { ApplicationReview, ApplicationStatus } from "../features/onboarding/ApplicationOverview";
import { Action, Notice, Shell, useRequest } from "./Entry";
import { KycDocuments } from "./KycDocuments";
import { LocationLookup } from "./LocationLookup";

type Route = Extract<MockStep, "/business-details" | "/business-lines" | "/gst" | "/kyc" | "/agreement" | "/review" | "/status">;
type StepId = OnboardingSteps["steps"][number]["id"];

export function Onboarding({ step }: { step: Route }) {
  return APP_CONFIG.dataMode === "MOCK" ? <MockOnboarding step={step} /> : <RemoteOnboarding route={step} />;
}

function RemoteOnboarding({ route }: { route: Route }) {
  const customer = useAccess((state) => state.customer);
  const startup = useRequest(true);
  const reauthenticate = useRequest();
  const started = useRef(false);
  const [selected, setSelected] = useState<StepId | undefined>(() =>
    route === "/kyc" ? "kyc" : route === "/agreement" ? "agreement" : route === "/review" ? "submit"
      : route === "/status" ? undefined : "business");
  const [openedUrl, setOpenedUrl] = useState("");
  const [openError, setOpenError] = useState("");
  const [notice, setNotice] = useState<{ id: number; text: string }>();
  useEffect(() => {
    if (!started.current) { started.current = true; void startup.run(restoreCustomer, true); }
  }, []);
  const query = useQuery({ queryKey: ["applicant", "steps"], queryFn: ({ signal }) => getOnboardingSteps(signal), enabled: customer, refetchOnWindowFocus: false });
  const data = query.data;
  const chosen = data?.steps.find((item) => item.id === selected && item.accessible)
    ?? data?.steps.find((item) => item.id === data.currentStep && item.accessible)
    ?? data?.steps.find((item) => item.id === "kyc" && item.correctionsAllowed && item.accessible);
  const refreshing = query.isFetching || Boolean(query.error);
  const visibleBlockers = chosen?.blockers.filter((blocker) => {
    const text = blocker.trim().toLowerCase();
    if (chosen.id === "business" && text === "complete business details and declare gst registration") return false;
    if (chosen.id === "owner" && (text === "owner full name is required" || text === "owner email is required")) return false;
    if (chosen.id === "primary-branch" && text === "complete all primary shop/branch details, including location coordinates") return false;
    if (chosen.id === "kyc" && chosen.documents.some((item) => text === `${item.documentType.name} is missing, rejected, or expired`.toLowerCase())) return false;
    return !(chosen.id === "agreement" && text === "current seller agreement has not been accepted" && !chosen.agreement?.accepted);
  }) ?? [];
  const submissionBlockers = data?.editable && !data.canSubmit && chosen?.id !== "submit"
    ? data.steps.find((item) => item.id === "submit")?.blockers.filter((blocker) => !chosen?.blockers.includes(blocker)) ?? []
    : [];
  async function refresh() {
    const result = await query.refetch();
    if (!result.isSuccess) throw result.error ?? new ApiError("Could not refresh application steps.");
  }
  async function perform(action: () => Promise<unknown>) {
    try { await action(); }
    catch (error) {
      try { await refresh(); } catch { throw new ApiError("The action failed and application steps could not be refreshed. Refresh before retrying."); }
      throw error;
    }
    await refresh();
    setSelected(undefined);
    setNotice({ id: Date.now(), text: chosen?.id === "submit" ? "Application submitted for review." : chosen?.id === "agreement" ? "Agreement accepted." : `${chosen?.title ?? "Details"} saved.` });
  }
  const errorText = (error: Error) => error instanceof ApiError
    ? [error.message, error.requestId && `Request ID: ${error.requestId}`].filter(Boolean).join(" ")
    : "Unable to load application steps.";

  return <Shell title="Seller application" intro={data?.application?.submittedAt ? "Track your application and review the details you submitted." : "Complete each available section in order. Your application is not submitted until you confirm submission."}
    toast={notice ? <Toast key={notice.id} message={notice.text} onDismiss={() => setNotice(undefined)} /> : undefined}>
    {startup.pending ? <Notice text="Checking applicant access…" /> : null}
    {startup.error ? <Notice text={startup.error} error /> : null}
    {!customer && !startup.pending ? <><Notice text="A verified applicant session is required." /><Action label="Verify applicant mobile" onPress={() => router.replace("/apply")} /></> : null}
    {customer ? <>
      {query.isFetching ? <Notice text="Refreshing application steps…" /> : null}
      {query.error ? <><Notice text={errorText(query.error)} error /><Action label="Retry application steps" onPress={() => void query.refetch()} /></> : null}
      {data?.application && (data.application.submittedAt || !chosen || data.application.status !== "APPLIED") ? <ApplicationStatus application={data.application} /> : null}
      {data && chosen ? <>
        <OnboardingStepper steps={data.steps.map((item) => ({ path: item.id, title: item.title, complete: item.complete, accessible: item.accessible }))}
          current={data.steps.findIndex((item) => item.id === chosen.id)} onNavigate={(id) => setSelected(id)} />
        {visibleBlockers.map((blocker) => <Notice key={blocker} text={blocker} />)}
        {chosen.id === "business" || chosen.id === "owner" || chosen.id === "primary-branch"
          ? <DetailsStep key={chosen.id} step={chosen} refreshing={refreshing} save={(values) => perform(() => saveOnboardingForm(chosen, values))} /> : null}
        {chosen.id === "kyc" ? <KycDocuments step={chosen} editable={data.editable} refreshing={refreshing} refresh={refresh} /> : null}
        {chosen.id === "agreement" ? chosen.agreement?.documentUrl?.startsWith("https://") ? <Panel title="Review your seller agreement">
          <Copy>{chosen.agreement.title ?? "Seller agreement"}{chosen.agreement.version != null ? ` · Version ${chosen.agreement.version}` : ""}</Copy>
          <Copy>{chosen.agreement.accepted ? "You have accepted the current agreement." : "Open and read the agreement, then confirm your acceptance to continue."}</Copy>
          <Actions><Button label="Open agreement" disabled={refreshing} onPress={() => {
            const url = chosen.agreement?.documentUrl;
            if (url) { setOpenError(""); void openDocument(url).then(() => setOpenedUrl(url)).catch(() => { setOpenedUrl(""); setOpenError("Could not open the agreement. Please try again."); }); }
          }} /></Actions>
          {openError ? <Notice text={openError} error /> : null}
          {!chosen.agreement.accepted && openedUrl === chosen.agreement.documentUrl && !refreshing
            ? <Confirm primary label="Accept agreement" message="Confirm that you have read and accept this agreement." action={() => perform(() => runOnboardingAction(chosen.actions, { method: "POST", path: "/seller-applications/me/agreement/accept" }))} />
            : null}
        </Panel> : <Notice error text="No usable agreement document was returned. Contact Partlane support." /> : null}
        {chosen.id === "submit" ? <>
          <ApplicationReview data={data} onNavigate={setSelected} />
          {data.canSubmit && !refreshing
            ? <Confirm primary label="Submit application" message="Submit this application for Partlane review? Submission is not approval."
              action={() => perform(() => runOnboardingAction(chosen.actions, { method: "POST", path: "/seller-applications/me/submit" }))} />
            : <Notice text={refreshing ? "Checking your application before submission…" : "Complete the outstanding requirements above before submitting your application."} />}
        </> : null}
        {chosen.complete && data.steps.some((item, index) => data.steps[index - 1]?.id === chosen.id && item.accessible)
          ? <Button label="Continue to next section" primary disabled={refreshing} onPress={() => {
            const next = data.steps[data.steps.findIndex((item) => item.id === chosen.id) + 1];
            if (next?.accessible) setSelected(next.id);
          }} /> : null}
      </> : null}
      {data && !chosen && data.application && !data.editable ? <ApplicationReview data={data} onNavigate={setSelected} /> : null}
      {data?.application?.status === "APPROVED" ? <>
        <Notice text="Your application is approved. Sign in again to access your seller dashboard." />
        {reauthenticate.error ? <Notice error text={reauthenticate.error} /> : null}
        <Action label="Sign in to seller account" disabled={reauthenticate.pending} onPress={() => void reauthenticate.run(async () => { await signOut(); router.replace("/sign-in"); })} />
      </> : null}
      {data && !chosen && !data.application ? <Notice text="No application step is currently available. Refresh or contact support." /> : null}
      {submissionBlockers.length ? <Disclosure label="Submission requirements">{submissionBlockers.map((blocker) => <Notice key={blocker} text={blocker} />)}</Disclosure> : null}
      <Actions><Button label="Refresh application" disabled={query.isFetching} onPress={() => void query.refetch()} />
        <Button label="Back to applicant account" href="/apply" /></Actions>
    </> : null}
  </Shell>;
}

function DetailsStep({ step, refreshing, save }: {
  step: FormStep; refreshing: boolean; save: (values: Record<string, string | number | string[]>) => Promise<void>;
}) {
  const [selectedPlace, setSelectedPlace] = useState<string>();
  const needsLines = step.fields.some((field) => field.optionsEndpoint === "/api/v1/catalogue/business-lines");
  const unsupported = step.fields.find((field) => field.optionsEndpoint && field.optionsEndpoint !== "/api/v1/catalogue/business-lines");
  const lines = useQuery({ queryKey: ["reference", "business-lines"], queryFn: ({ signal }) => getBusinessLines(signal), enabled: needsLines });
  if (unsupported) return <Notice error text={`Unsupported options source for ${unsupported.label}. Contact support.`} />;
  if (needsLines && lines.isFetching) return <Notice text="Loading business line options…" />;
  if (needsLines && lines.error) return <><Notice error text="Could not load business line options." /><Button label="Retry options" onPress={() => void lines.refetch()} /></>;
  const sourceFields = step.fields.filter((field) => field.visible !== false &&
    !(selectedPlace && step.id === "primary-branch" && ["latitude", "longitude"].includes(field.name)))
    .map((field) => step.id === "owner" && field.name === "phone" ? { ...field, readOnly: true } : field);
  const fields: FormField[] = sourceFields.filter((field) => !(selectedPlace && step.id === "primary-branch" &&
    ["coordinateSource", "googlePlaceId"].includes(field.name))).map((field) => ({
    key: field.name, label: `${field.label}${field.readOnly ? " (read-only)" : field.required ? " *" : " (optional)"}`,
    options: field.options?.map((value) => ({ value, label: human(value) }))
      ?? (field.optionsEndpoint ? lines.data?.map((item) => ({ value: item.code, label: item.name })) : undefined),
    multiple: field.type === "multiselect",
    indianPhone: field.type === "tel", readOnly: field.readOnly,
    numeric: field.type === "number", signed: field.type === "number",
    group: step.id === "business" ? businessFieldGroup(field.name) : undefined,
  }));
  return <>
    <View style={businessStyles.sectionHeading}>
      <View style={businessStyles.headingCopy}>
        <Text style={businessStyles.title}>{step.id === "business" ? "Business information" : step.title}</Text>
        <Text style={businessStyles.subtitle}>{step.id === "owner" ? "Your verified mobile number cannot be changed here." : step.id === "primary-branch" ? "Enter the contact, address and location details of your primary shop." : "Enter the details that will appear on your seller account."}</Text>
      </View>
      <Text style={businessStyles.required}>* Required</Text>
    </View>
    {step.id === "primary-branch" ? <LocationLookup selected={selectedPlace} select={setSelectedPlace} /> : null}
    <Form key={JSON.stringify(step.values)} fields={fields} initial={step.values ?? {}} disabled={refreshing} label="Save and continue"
      submit={(values) => save(onboardingFormPayload(step, values, selectedPlace))} />
  </>;
}

function businessFieldGroup(name: string) {
  if (/email|phone|website|url/i.test(name)) return "Contact details";
  if (/gst|tax|registration/i.test(name)) return "GST & registration";
  if (/business|display|legal/i.test(name)) return "Business identity";
  return "Additional details";
}

const businessStyles = StyleSheet.create({
  sectionHeading: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: p.border },
  headingCopy: { flex: 1, gap: 4 },
  title: { color: p.ink, fontFamily: f.bold, fontSize: 18, lineHeight: 24 },
  subtitle: { color: p.secondary, fontFamily: f.regular, fontSize: 13, lineHeight: 19 },
  required: { color: p.blue, backgroundColor: p.blueSoft, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 5, fontFamily: f.semibold, fontSize: 11 },
});

