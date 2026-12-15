import { supportTickets } from "@/data/support.mock";
import type { SupportTicket } from "@/types/domain";
import { respond } from "./mock-client";

export const supportService = {
  getTickets: () => respond(supportTickets),
  createSupportTicket: (input: Pick<SupportTicket, "subject" | "category">) =>
    respond(
      {
        ...input,
        id: `PL-TKT-${Date.now()}`,
        status: "open" as const,
        priority: "normal" as const,
        createdAt: "Just now",
      },
      "Support ticket created.",
    ),
};
