import { router } from "expo-router";
import { useRef, useState } from "react";
import { z } from "zod";
import { openDocument } from "../../adapters/externalViewer";
import { pickDocument } from "../../adapters/filePicker";
import { transfer } from "../../adapters/presignedUpload";
import { uploadThenComplete } from "../../adapters/uploadContract";
import { ApiError, decode } from "../../api/client";
import { at, decimal, integer, newIntentKey, read, ref, text, uuid, write } from "../../api/liveOperations";
import { confirmedWrites, reads } from "../../api/operations";
import { notificationPreference, updateNotificationPreference } from "../../api/sellerReads";
import { api, signOut } from "../../auth";
import { Action, Notice } from "../Entry";
import { Button, Card, Copy, Nav } from "./Workspace";
import { clean, Confirm, LiveForm, Records, Result, useLive, useSave } from "./liveUi";

const profile = z.object({ id: uuid, businessName: text, displayName: text.nullish(), businessEmail: text.nullish(),
  businessPhone: text.nullish(), websiteUrl: text.nullish(), status: text, kycStatus: text, membershipRole: text });
function useProfile() { return useLive(["profile"], (signal) => read(reads.profile, profile, signal)); }
export function Profile({ widget = false }: { widget?: boolean }) {
  const query = useProfile();
  return <Card title={widget ? "Seller account" : "Business profile"}><Result query={query}>{(row) => <>
    <Copy>{row.displayName || row.businessName} · {row.status}</Copy>
    <Copy>KYC: {row.kycStatus} · Role: {row.membershipRole}</Copy>
    {!widget && <>
      <Copy>{[row.businessEmail, row.businessPhone, row.websiteUrl].filter(Boolean).join(" · ") || "No contact details returned."}</Copy>
      {row.membershipRole === "OWNER" && <LiveForm title="Update business contact details"
        fields={[["displayName", "New display name"], ["businessEmail", "New email"], ["businessPhone", "New 10-digit phone"], ["websiteUrl", "New website URL"]]}
        task={async (values) => confirmedWrites.updateProfile(clean(values))} />}
    </>}
  </>}</Result></Card>;
}
const analytics = z.object({ revenue: decimal, currency: text, orderCount: integer, paidOrderCount: integer,
  topProducts: z.array(z.object({ product: ref.nullable(), quantitySold: integer, revenue: decimal })) });
export function Analytics() {
  const query = useLive(["analytics"], (signal) => read(reads.analytics, analytics, signal));
  return <Card title="Catalogue analytics · all time"><Result query={query}>{(row) => <>
    <Copy>Revenue {row.currency} {row.revenue} · {row.paidOrderCount} paid orders out of {row.orderCount}</Copy>
    <Records rows={row.topProducts} empty="No top products returned.">{(entry) => <Copy key={entry.product?.id ?? `${entry.revenue}-${entry.quantitySold}`}>
      {entry.product?.name ?? "Product unavailable"} · {entry.quantitySold} units · {row.currency} {entry.revenue}
    </Copy>}</Records>
  </>}</Result></Card>;
}
export function Reviews() {
  const query = useLive(["reviews"], (signal) => read(reads.reviews, z.array(z.object({
    id: uuid, rating: z.number(), body: text.nullish(), status: text, verifiedPurchase: z.boolean(),
  })), signal));
  return <Card title="Seller reviews"><Result query={query}>{(rows) => <Records rows={rows}>{(row) => <Card key={row.id} title={`${row.rating} / 5 · ${row.status}`}>
    {row.verifiedPurchase && <Copy>Verified purchase</Copy>}<Copy>{row.body ?? "No written review."}</Copy>
  </Card>}</Records>}</Result></Card>;
}
const notification = z.object({ id: uuid, title: text, body: text, category: text, readAt: text.nullable(), createdAt: text });
export function Notifications() {
  const query = useLive(["notifications"], (signal) => read(reads.notifications, z.array(notification), signal));
  const unread = useLive(["notifications", "unread"], (signal) => read(reads.unread, z.object({ unreadCount: integer }), signal));
  const prefs = useLive(["notifications", "preferences"], (signal) => read(reads.preferences, z.array(notificationPreference), signal));
  return <>
    <Card title="Inbox">
      <Result query={unread}>{({ unreadCount }) => <><Copy>{unreadCount} unread</Copy>
        {unreadCount > 0 && <Confirm label="Mark all notifications read" task={confirmedWrites.markAllRead} />}</>}</Result>
      <Result query={query}>{(rows) => <Records rows={rows}>{(row) => <Card key={row.id} title={row.title}>
        <Copy>{row.category} · {row.readAt ? "Read" : "Unread"} · {row.createdAt.slice(0, 10)}</Copy>
        <Copy>{row.body}</Copy>
        {!row.readAt && <Confirm label="Mark notification read" task={() => confirmedWrites.markRead(row.id)} />}
      </Card>}</Records>}</Result>
    </Card>
    <Card title="Notification preferences">
      <Copy>Push delivery is not configured in this build.</Copy>
      <Result query={prefs}>{(rows) => <>
        <Records rows={rows} empty="No preferences saved yet.">{(row) => <Card key={`${row.channel}:${row.category}`} title={`${row.channel} · ${row.category}`}>
          <Copy>{row.enabled ? "Enabled" : "Disabled"}</Copy>
          {row.channel !== "PUSH" && <Confirm label={row.enabled ? "Disable preference" : "Enable preference"} task={() => updateNotificationPreference({ ...row, enabled: !row.enabled })} />}
        </Card>}</Records>
        <LiveForm title="Set a notification preference" fields={[["channel", "Channel (IN_APP, EMAIL or SMS)"],
          ["category", "Category (TRANSACTIONAL, SECURITY, MARKETING, SUPPORT, SYSTEM)"], ["enabled", "Enabled (yes/no)"]]}
          task={async (values) => updateNotificationPreference({
            channel: z.enum(["IN_APP", "EMAIL", "SMS"]).parse(values.channel.trim().toUpperCase()),
            category: notificationPreference.shape.category.parse(values.category.trim().toUpperCase()),
            enabled: z.enum(["yes", "no"]).parse(values.enabled.trim().toLowerCase()) === "yes",
          })} />
      </>}</Result>
    </Card>
  </>;
}

const session = z.object({ id: uuid, deviceName: text.nullish(), platform: text.nullish(), lastUsedAt: text.nullish(), expiresAt: text });
async function clearSession() {
  try { await signOut(); } finally { router.replace("/sign-in"); }
}
export function Security() {
  const identity = useLive(["current-session"], (signal) => read("/auth/me", z.object({ user: z.object({ sessionId: uuid }) }), signal));
  const sessions = useLive(["sessions"], (signal) => read(reads.sessions, z.array(session), signal));
  return <>
    <Card title="Seller sign-in">
      <Copy>Seller access uses SMS OTP. Password-based sign-in and seller authenticator login are not available.</Copy>
    </Card>
    <Card title="Seller sessions">
      <Result query={identity}>{({ user }) => <Result query={sessions}>{(rows) => <Records rows={rows}>{(row) =>
        <Card key={row.id} title={row.deviceName ?? row.platform ?? "Seller session"}>
          <Copy>{row.id === user.sessionId ? "Current session · " : ""}Expires {row.expiresAt}</Copy>
          {row.id !== user.sessionId && <Confirm label="Revoke session" task={() => write(at(reads.sessions, row.id), "DELETE")} />}
        </Card>}</Records>}</Result>}</Result>
      <Confirm label="Sign out this session" task={async () => { await confirmedWrites.logoutCurrent(); await clearSession(); }} />
      <Confirm label="Sign out all seller sessions" task={async () => { await confirmedWrites.logoutAll(); await clearSession(); }} />
      <Confirm label="Clear this device only" task={clearSession} />
    </Card>
  </>;
}

const attachment = z.object({ id: uuid, originalName: text });
const conversation = z.object({ id: uuid, subject: text, status: text,
  messages: z.array(z.object({ id: uuid, content: text.nullable(), createdAt: text, attachments: z.array(attachment).optional() })) });
export function Support({ id }: { id?: string }) { return id ? <SupportDetail id={id} /> : <SupportList />; }
function SupportList() {
  const list = useLive(["support"], (signal) => read(reads.support, z.array(conversation), signal));
  const categories = useLive(["support", "categories"], (signal) => read(reads.categories, z.array(ref), signal));
  const [category, setCategory] = useState<string>();
  return <Card title="Support conversations">
    <Result query={list}>{(rows) => <>
      <Records rows={rows}>{(row) => <Nav key={row.id} to={{ pathname: "/support/[conversationId]", params: { conversationId: row.id } }}
        label={`${row.subject} · ${row.status}`} light />}</Records>
      <Result query={categories}>{(rows) => <>
        <Button label={category ? "Clear category" : "No category selected"} action={() => setCategory(undefined)} />
        {rows.map((row) => <Button key={row.id} label={`${row.name}${category === row.id ? " · selected" : ""}`} action={() => setCategory(row.id)} />)}
      </>}</Result>
      <LiveForm title="Start a conversation" fields={[["subject", "Subject"], ["message", "Message"]]}
        task={async (values) => confirmedWrites.createConversation({
          ...z.object({ subject: text.trim().min(3).max(200), message: text.trim().min(1).max(10000) }).parse(values), categoryId: category,
        })} />
    </>}</Result>
  </Card>;
}
function SupportDetail({ id }: { id: string }) {
  const path = at(reads.support, id);
  const query = useLive(["support", id], (signal) => read(path, conversation, signal));
  const intent = useRef<{ content: string; clientMessageId: string }>(undefined);
  return <Result query={query}>{(row) => <Card title={row.subject}>
    <Copy>{row.status}</Copy>
    <Confirm label="Mark conversation read" task={() => write(`${path}/read`, "POST")} />
    <Records rows={row.messages} empty="No messages yet.">{(message) => <Card key={message.id} title={message.createdAt}>
      {message.content && <Copy>{message.content}</Copy>}
      {message.attachments?.map((item) => <Attachment key={item.id} path={`${at(`${path}/attachments`, item.id)}/download`} name={item.originalName} />)}
    </Card>}</Records>
    {row.status !== "CLOSED" && <>
      <LiveForm title="Reply to support" fields={[["content", "Message"]]} task={async (values) => {
        const content = text.trim().min(1).max(10000).parse(values.content);
        if (intent.current?.content !== content) intent.current = { content, clientMessageId: newIntentKey() };
        await write(`${path}/messages`, "POST", intent.current);
        intent.current = undefined;
      }} />
      <SupportUpload path={path} />
    </>}
  </Card>}</Result>;
}
function Attachment({ path, name }: { path: `/${string}`; name: string }) {
  const save = useSave();
  return <><Action label={`Open ${name}`} disabled={save.busy} onPress={() => save.run(async () => {
    const { downloadUrl } = await read(path, z.object({ downloadUrl: z.url() }));
    await openDocument(downloadUrl);
  })} />{save.error && save.notice && <Notice text={save.notice} error />}</>;
}
function SupportUpload({ path }: { path: `/${string}` }) {
  const save = useSave();
  const controller = useRef<AbortController>(undefined);
  const [progress, update] = useState<number>();
  return <>
    <Action label={save.busy ? "Attaching file…" : "Attach a PDF or image"} disabled={save.busy} onPress={() => save.run(async () => {
      const task = new AbortController();
      controller.current = task;
      try {
        const file = await pickDocument(Number.MAX_SAFE_INTEGER);
        if (!file || task.signal.aborted) return false;
        const metadata = { originalName: file.name, contentType: file.mimeType, sizeBytes: file.size };
        const signed = decode(await api.write(`${path}/attachments/upload-url`, "POST", "seller", metadata, task.signal),
          z.object({ uploadUrl: z.url(), storageKey: text.min(1), maximumFileSizeBytes: integer }));
        if (file.size > signed.maximumFileSizeBytes) throw new ApiError("File exceeds the server upload limit.");
        await uploadThenComplete({ url: signed.uploadUrl, storageKey: signed.storageKey, method: "PUT", headers: { "Content-Type": file.mimeType } },
          file, task.signal, transfer, (body, signal) => api.write(`${path}/attachments/complete`, "POST", "seller", { ...body, contentType: file.mimeType }, signal), update);
      } finally { controller.current = undefined; update(undefined); }
    })} />
    {progress !== undefined && <Copy>Upload progress: {Math.round(progress * 100)}%</Copy>}
    {save.busy && <Button label="Cancel attachment" action={() => controller.current?.abort()} />}
    {save.notice && <Notice text={save.notice} error={save.error} />}
  </>;
}
