import { useState } from "react";
import { router } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import { Bell, CheckCheck, CircleHelp, Laptop, LockKeyhole, MessageSquare, Paperclip, Plus, ShieldCheck, Star, UserRound } from "lucide-react-native";
import { localAuthAdapter, demoPasswordChangeSchema } from "../../adapters/local/auth";
import { localNotificationsAdapter } from "../../adapters/local/notifications";
import { localProfileAdapter } from "../../adapters/local/profile";
import { localSupportAdapter, supportCategories, ticketSchema } from "../../adapters/local/support";
import { useMockStore } from "../../adapters/local/store";
import { Actions, Button, Confirm, Copy, Disclosure, Facts, Form, Input, Panel, Rows, Status, Toggle, field, human, useFeedback } from "../../components/ui/demo";
import { formatShortDate as date, makeMockId, type ScenarioId, type SupportAttachment } from "../../mocks/factories";
import { SCENARIOS } from "../../mocks/scenarios";
import { palette as p } from "../../theme/tokens";
import { Missing } from "./Merchandise";
import { create, detail } from "./navigation";

function Attachments({ items, change }: { items: SupportAttachment[]; change: (items: SupportAttachment[]) => void }) {
  const { run, feedback } = useFeedback();
  return <>{items.map((item) => <Actions key={item.id}><Copy>{item.originalName} · Attached locally</Copy><Button label={`Remove ${item.originalName}`} onPress={() => change(items.filter((row) => row.id !== item.id))} /></Actions>)}
    <Actions><Button icon={Paperclip} label="Choose demo attachment" onPress={() => void run(async () => {
      const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: false });
      if (!result.canceled && result.assets[0]) {
        const file = result.assets[0];
        change([...items, { id: makeMockId("att"), originalName: file.name, mimeType: file.mimeType ?? "application/octet-stream", sizeBytes: file.size ?? 0, simulatedStatus: "SIMULATED_ATTACHED" }]);
      }
    }, "")} /></Actions>{feedback}</>;
}
export function Support({ id }: { id?: string }) {
  const { db } = useMockStore();
  const [attachments, setAttachments] = useState<SupportAttachment[]>([]);
  const { run, feedback } = useFeedback();
  const row = db.supportConversations.find((entry) => entry.id === id);
  if (id === "new") return <Panel title="Create support ticket"><Copy>Local only. Attachments are saved by name.</Copy>
    <Form fields={[field("subject"), field("category", "Category", supportCategories.map((value) => ({ value, label: value }))), { ...field("message"), multiline: true }]} label="Create local ticket" submit={(values) => router.replace(detail("support", localSupportAdapter.create(ticketSchema.parse(values), attachments).id))}>
      <Attachments items={attachments} change={setAttachments} />
    </Form></Panel>;
  if (row) return <><Panel title={row.subject} caption={`${row.ticketNumber} · ${row.category}`} action={<Status value={row.status} />} />
    <Panel title="Conversation"><Rows rows={row.messages.map((message) => ({ id: message.id, title: `${message.senderName} · ${date(message.createdAt)}`, sub: `${message.content}${message.attachments.length ? `\nAttachments: ${message.attachments.map((item) => `${item.originalName} (local)`).join(", ")}` : ""}` }))} /></Panel>
    {row.status !== "CLOSED" ? <Panel title="Reply" caption="Draft saves on this device"><Input label="Message" placeholder="Write a reply…" value={row.draftReply} multiline maxLength={4000} onChangeText={(text) => localSupportAdapter.draft(row.id, text)} />
      <Attachments items={attachments} change={setAttachments} /><Actions><Button primary label="Send simulated reply" onPress={() => void run(() => { localSupportAdapter.reply(row.id, row.draftReply, attachments); setAttachments([]); }, "Reply added to this local conversation.")} /></Actions>{feedback}</Panel> : null}
  </>;
  if (id) return <Missing />;
  return <Panel title="Support conversations" caption={`${db.supportConversations.length} local tickets`} action={<Button primary icon={Plus} label="Create support ticket" href={create("support")} />}><Rows rows={db.supportConversations.map((entry) => ({ id: entry.id, title: entry.subject, sub: `${entry.ticketNumber} · ${entry.category}${entry.draftReply ? " · Reply draft" : ""}`, status: entry.status, icon: MessageSquare }))} href={(key) => detail("support", key)} /></Panel>;
}
export function Notifications() {
  const { db } = useMockStore();
  const [unreadOnly, setUnread] = useState(false);
  const { run, feedback } = useFeedback();
  const preferences = useFeedback();
  const unread = db.notifications.filter((entry) => !entry.readAt).length;
  const rows = db.notifications.filter((entry) => !unreadOnly || !entry.readAt);
  return <><Panel title={`Inbox · ${unread} unread`} action={unread > 0 ? <Button icon={CheckCheck} label="Mark all read" onPress={() => void run(() => localNotificationsAdapter.markRead(), "Inbox marked as read.")} /> : null}><Actions><Button label="All" selected={!unreadOnly} onPress={() => setUnread(false)} /><Button label="Unread" selected={unreadOnly} onPress={() => setUnread(true)} /></Actions>
    <Rows key={String(unreadOnly)} rows={rows.map((entry) => ({ id: entry.id, title: entry.title, sub: `${entry.body} · ${date(entry.createdAt)}`, status: entry.readAt ? "READ" : "UNREAD", icon: Bell }))} action={(id) => void run(() => localNotificationsAdapter.markRead(id), "Marked as read.")} />{feedback}</Panel>
    <Panel title="Notification preferences" caption="In-app only">
      {db.notificationPreferences.filter((entry) => entry.channel === "IN_APP").map((entry) => <Toggle key={entry.category} label={human(entry.category)} value={entry.enabled} disabled={preferences.busy} change={(enabled) => void preferences.run(() => localNotificationsAdapter.preference(entry.category, enabled), "")} />)}
      {preferences.feedback}
    </Panel></>;
}
export function Profile() {
  const { profile } = useMockStore((state) => state.db);
  return <><Panel title={profile.businessName} caption={profile.sellerCode} action={<UserRound size={22} color={p.blue} />}><Copy>{profile.legalBusinessName} · {human(profile.legalType)}</Copy><Facts items={[{ label: "GST", value: human(profile.gstDeclaration) }, { label: "KYC", value: human(profile.simulatedKycStatus) }]} /></Panel>
    <Panel title="Public business contact"><Form fields={[field("displayName"), field("businessEmail"), field("businessPhone"), field("websiteUrl", "Website (optional)")]} initial={profile} submit={(values) => localProfileAdapter.update(values)} /></Panel></>;
}
export function Security() {
  const { db, auth } = useMockStore();
  const { run, feedback } = useFeedback();
  return <><Panel title="Active sessions" caption="Devices with access to this demo account">{db.sessions.map((session) => <Actions key={session.id}><Laptop size={18} color="#215CA9" /><Copy>{session.deviceName} · {session.platform} · {date(session.lastUsedAt)}{session.isCurrent ? " · Current" : ""}</Copy>
    {!session.isCurrent ? <Button label={`Revoke ${session.deviceName}`} onPress={() => void run(() => localAuthAdapter.revokeSession(session.id))} /> : null}</Actions>)}{feedback}</Panel>
    <Panel title="Multi-factor authentication" action={<Status value={auth.mfaStatus} />}><Actions><Button icon={ShieldCheck} label={auth.mfaStatus === "ENABLED" ? "Manage demo MFA" : "Enroll demo MFA"} href="/mfa-enrollment" /></Actions></Panel>
    <Panel title="Change demo password" action={<LockKeyhole size={22} color="#215CA9" />}><Copy>Use fictional passwords only. Passwords are never persisted.</Copy><Form fields={["currentPassword", "newPassword", "confirmPassword"].map((key) => ({ ...field(key), secret: true }))} label="Simulate password change" submit={(values) => localAuthAdapter.changePassword(demoPasswordChangeSchema.parse(values))} /></Panel>
  </>;
}
export function Settings() {
  const { scenario, preferences, setScenario, resetDemoData, mutatePreferences } = useMockStore();
  return <><Panel title="Demo scenarios" caption="Switching scenarios may replace local records."><Copy>{SCENARIOS[scenario].summary}</Copy>
    <Actions>{(Object.keys(SCENARIOS) as ScenarioId[]).map((value) => <Button label={human(value)} key={value} selected={value === scenario} onPress={() => setScenario(value)} />)}</Actions>
    <Confirm label="Reset Demo Data" message="Discard all local changes and reload the normal demo dataset?" action={() => resetDemoData()} />
    </Panel>
    <Panel title="Application preferences"><Toggle label="Display INR instead of ₹" value={preferences.currencyDisplay === "CODE"} change={(value) => mutatePreferences({ currencyDisplay: value ? "CODE" : "SYMBOL" })} />
      <Toggle label="Low-stock banner" value={preferences.lowStockBanner} change={(value) => mutatePreferences({ lowStockBanner: value })} />
      <Toggle label="Compact record rows" value={preferences.compactTables} change={(value) => mutatePreferences({ compactTables: value })} /><Actions>
      <Button label="Notification preferences" href="/notifications" /><Button label="Security and sessions" href="/security" /></Actions></Panel>
    <Panel title="About Partlane Seller"><Disclosure label="About demo mode"><Copy>Fictional records stay on this device. Push delivery, banking, courier booking and government verification are not connected.</Copy></Disclosure>
      <Actions><Button icon={CircleHelp} label="Get demo help" href="/support" /><Button label="Welcome screen" href="/" /></Actions><Confirm label="Sign out" message="End the local demo session? Demo records will remain on this device." action={async () => { await localAuthAdapter.logout(); router.replace("/"); }} /></Panel>
  </>;
}
export function Reviews() {
  const { reviews } = useMockStore((state) => state.db);
  return <Panel title="Buyer feedback" caption={`${reviews.length} verified demo reviews`}><Rows rows={reviews.map((entry) => ({ id: entry.id, title: entry.productName, sub: `${entry.reviewerName} · ${entry.body} · ${date(entry.createdAt)}`, value: `${entry.rating}/5`, status: entry.verifiedPurchase ? "VERIFIED_DEMO_PURCHASE" : undefined, icon: Star }))} /></Panel>;
}
