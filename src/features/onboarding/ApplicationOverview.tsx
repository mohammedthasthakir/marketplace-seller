import { StyleSheet, Text, View } from "react-native";
import type { OnboardingSteps } from "../../api/onboardingSteps";
import { Button, human } from "../../components/ui/demo";
import { WorkspaceIllustration } from "../../components/ui/illustrations";
import { palette as p, typefaces as f } from "../../theme/tokens";

type StepId = OnboardingSteps["steps"][number]["id"];

export function ApplicationReview({ data, onNavigate }: { data: OnboardingSteps; onNavigate: (id: StepId) => void }) {
  return <View style={s.overview}>
    <View style={s.heading}>
      <Text accessibilityRole="header" style={s.title}>Review your application</Text>
      <Text style={s.description}>Check your details before submitting them for review.</Text>
    </View>
    {data.steps.map((step) => step.id === "business" || step.id === "owner" || step.id === "primary-branch" ? <View key={step.id} style={s.section}>
      <View style={s.sectionHeader}><Text accessibilityRole="header" style={s.sectionTitle}>{step.title}</Text>
        {step.accessible && data.editable ? <Button label={`Edit ${step.title.toLowerCase()}`} onPress={() => onNavigate(step.id)} /> : null}
      </View>
      {step.values ? <View style={s.grid}>{step.fields.map((field) => {
        const value = step.values?.[field.name];
        const display = Array.isArray(value) ? value.map(human).join(", ")
          : typeof value === "string" && value && (field.type === "select" || field.type === "multiselect") ? human(value) : value;
        return <View key={field.name} style={s.fact}><Text style={s.label}>{field.label}</Text><Text style={s.value}>{display === null || display === undefined || display === "" ? "Not provided" : String(display)}</Text></View>;
      })}</View> : <Text style={s.description}>{step.title} are not available.</Text>}
    </View> : step.id === "kyc" ? <View key={step.id} style={s.section}>
      <View style={s.sectionHeader}><Text accessibilityRole="header" style={s.sectionTitle}>{step.title}</Text>
        {step.accessible && (data.editable || step.correctionsAllowed) ? <Button label="Edit KYC documents" onPress={() => onNavigate(step.id)} /> : null}
      </View>
      {data.editable ? <Text style={s.description}>Uploaded documents will be reviewed after you submit your application.</Text> : null}
      {step.documents.length ? step.documents.map((item) => <View key={item.requirementId} style={s.document}>
        <View style={s.documentText}><Text style={s.value}>{item.documentType.name}</Text>
          <Text style={s.label}>{item.document?.originalName || (item.required ? "Required" : "Optional")}</Text></View>
        <Text style={s.documentStatus}>{item.document?.expired ? "Expired" : item.document ? human(item.document.status) : "Not uploaded"}</Text>
      </View>) : <Text style={s.description}>No document requirements were returned.</Text>}
    </View> : step.id === "agreement" ? <View key={step.id} style={s.section}>
      <View style={s.sectionHeader}><Text accessibilityRole="header" style={s.sectionTitle}>{step.title}</Text>
        {step.accessible && data.editable ? <Button label="View seller agreement" onPress={() => onNavigate(step.id)} /> : null}
      </View>
      {step.agreement ? <>
        <Text style={s.value}>{step.agreement.title || "Seller agreement"}{step.agreement.version != null ? ` · Version ${step.agreement.version}` : ""}</Text>
        <Text style={s.description}>{step.agreement.accepted ? "Accepted" : "Not accepted"}</Text>
      </> : <Text style={s.description}>Agreement details are not available.</Text>}
    </View> : null)}
  </View>;
}

export function ApplicationStatus({ application }: { application: NonNullable<OnboardingSteps["application"]> }) {
  const status = application.status;
  const title = status === "UNDER_REVIEW" ? "Application under review"
    : status === "APPROVED" ? "Application approved"
    : status === "REJECTED" ? "Application rejected"
    : status === "APPLIED" && !application.submittedAt ? "Application in progress"
    : `Application ${human(status)}`;
  const description = status === "UNDER_REVIEW" ? "Your application has been submitted and is being reviewed."
    : status === "APPROVED" ? "Your application has been approved."
    : status === "REJECTED" ? "Your application was not approved. Contact support for more information."
    : status === "APPLIED" && !application.submittedAt ? "Complete the available sections before submitting."
    : "Check the latest application details below.";
  return <View style={s.statusCard}>
    <View style={s.statusHeader}>
      <WorkspaceIllustration kind={status === "APPROVED" ? "success" : "setup"} width={80} />
      <View style={s.statusCopy}>
        <Text style={s.eyebrow}>APPLICATION STATUS</Text>
        <Text accessibilityRole="header" style={s.title}>{title}</Text>
        <Text style={s.description}>{description}</Text>
        {application.submittedAt ? <Text style={s.submitted}>Submitted on {application.submittedAt.slice(0, 10)}</Text> : null}
      </View>
    </View>
  </View>;
}

const s = StyleSheet.create({
  overview: { gap: 12 },
  heading: { gap: 5, paddingVertical: 6 },
  title: { color: p.ink, fontFamily: f.bold, fontSize: 20, lineHeight: 27 },
  description: { color: p.secondary, fontFamily: f.regular, fontSize: 14, lineHeight: 21 },
  section: { backgroundColor: p.surface, borderColor: p.border, borderWidth: 1, borderRadius: 12, padding: 16, gap: 12 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 },
  sectionTitle: { color: p.ink, fontFamily: f.semibold, fontSize: 16, lineHeight: 22 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  fact: { flexBasis: 180, flexGrow: 1, minWidth: 0, gap: 4 },
  label: { color: p.muted, fontFamily: f.regular, fontSize: 12, lineHeight: 18 },
  value: { color: p.ink, fontFamily: f.semibold, fontSize: 14, lineHeight: 21 },
  document: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, borderTopWidth: 1, borderTopColor: p.border, paddingTop: 10 },
  documentText: { flex: 1, gap: 2 },
  documentStatus: { color: p.secondary, backgroundColor: p.surfaceSubtle, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 5, fontFamily: f.semibold, fontSize: 12 },
  statusCard: { backgroundColor: p.surfaceSubtle, borderWidth: 1, borderColor: p.border, borderRadius: 14, padding: 20, gap: 8 },
  statusHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  statusCopy: { flex: 1, minWidth: 0, gap: 6 },
  eyebrow: { color: p.blue, fontFamily: f.semibold, fontSize: 11, letterSpacing: 0.8 },
  submitted: { color: p.secondary, fontFamily: f.semibold, fontSize: 12, marginTop: 4 },
});
