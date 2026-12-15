import { z } from "zod";
import { ApiError } from "../../../api/client";
import { DEMO_META, makeMockId, type SupportAttachment, type SupportConversationRecord } from "../../../mocks/factories";
import { guardMockAccess } from "../store";

export const supportCategories = ["Orders & Fulfilment", "Catalogue & Offers", "Settlements & GST", "Account & Branches"] as const;
const messageSchema = z.string().trim().min(3, "Enter at least 3 characters.").max(4000);
export const ticketSchema = z.object({ subject: z.string().trim().min(5).max(180), category: z.enum(supportCategories), message: messageSchema });

function makeReply(content: string, attachments: SupportAttachment[]) {
  return { id: makeMockId("msg"), sender: "SELLER" as const, senderName: "Demo seller", content, attachments, createdAt: new Date().toISOString() };
}

export const localSupportAdapter = {
  create(input: z.input<typeof ticketSchema>, attachments: SupportAttachment[] = []) {
    const state = guardMockAccess();
    const data = ticketSchema.parse(input);
    const id = makeMockId("ticket");
    const row: SupportConversationRecord = { ...DEMO_META, id, ticketNumber: `SUP-${id.slice(-5).toUpperCase()}`, category: data.category, subject: data.subject, branchId: state.activeBranchId || undefined, status: "OPEN", unreadBySeller: false, draftReply: "", messages: [makeReply(data.message, attachments)], updatedAt: new Date().toISOString() };
    state.mutateDb((db) => ({ ...db, supportConversations: [row, ...db.supportConversations] }));
    return row;
  },
  draft(id: string, draftReply: string) {
    const state = guardMockAccess();
    state.mutateDb((db) => ({ ...db, supportConversations: db.supportConversations.map((row) => row.id === id ? { ...row, draftReply: draftReply.slice(0, 4000) } : row) }));
  },
  reply(id: string, content: string, attachments: SupportAttachment[] = []) {
    const state = guardMockAccess();
    const row = state.db.supportConversations.find((entry) => entry.id === id);
    if (!row || row.status === "CLOSED") throw new ApiError("This demo ticket cannot receive replies.", 409);
    const message = makeReply(messageSchema.parse(content), attachments);
    state.mutateDb((db) => ({ ...db, supportConversations: db.supportConversations.map((entry) => entry.id === id ? { ...entry, messages: [...entry.messages, message], draftReply: "", updatedAt: message.createdAt, status: "WAITING_FOR_SUPPORT", unreadBySeller: false } : entry) }));
  },
};
