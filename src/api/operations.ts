import { z } from "zod";
import { api } from "../auth";
import { ApiError, decode } from "./client";

// Server routes from the supplied seller contract. Raw responses from
// protected routes must be decoded with a feature's authoritative schema.
export const reads = {
  dashboard: "/seller/dashboard", analytics: "/seller/catalogue/analytics",
  catalogue: "/seller/catalogue/products", offers: "/seller/catalogue/offers",
  branches: "/seller/branches", inventory: "/seller/inventory",
  adjustments: "/seller/inventory/adjustment-requests", team: "/seller/team",
  orders: "/seller/orders", returns: "/seller/returns", earnings: "/seller/earnings",
  commission: "/seller/commission", holds: "/seller/financial-holds",
  settlements: "/seller/settlements", support: "/seller/support/conversations",
  categories: "/seller/support/conversations/categories",
  notifications: "/notifications", unread: "/notifications/unread-count",
  preferences: "/notifications/preferences", profile: "/seller/profile", reviews: "/seller/catalogue/reviews",
  sessions: "/auth/sessions",
} as const;
export const detailReads = {
  orders: reads.orders, branches: reads.branches, settlements: reads.settlements,
  support: reads.support,
} as const;

export function validRecordId(value: unknown): value is string {
  return typeof value === "string" && /^[a-zA-Z0-9_-]{1,180}$/.test(value);
}

export function recordPath<K extends keyof typeof detailReads>(resource: K, id: unknown) {
  if (!validRecordId(id)) throw new ApiError("This record link is invalid.");
  return `${detailReads[resource]}/${id}` as const;
}

export async function readSeller<T>(resource: keyof typeof reads, schema: z.ZodType<T>, signal?: AbortSignal) {
  return decode(await api.get(reads[resource], "seller", signal), schema);
}

export async function readSellerDetail<T>(resource: keyof typeof detailReads, id: unknown, schema: z.ZodType<T>, signal?: AbortSignal) {
  return decode(await api.get(recordPath(resource, id), "seller", signal), schema);
}

export function emptyPublicReference(raw: unknown) {
  // Both endpoints currently return []. Do not assume what non-empty records
  // look like, and do not render unrecognized records as an empty list.
  return decode(raw, z.tuple([]));
}

export async function getPublicReference(kind: "categories" | "brands", signal: AbortSignal) {
  return decodePublicReference(kind, await api.getPublic(`/catalogue/${kind}`, signal));
}

type CategoryReference = { id: string; name: string; children: CategoryReference[] };
const namedReference = z.object({ id: z.uuid(), name: z.string() });
const categoryReference: z.ZodType<CategoryReference> = namedReference.extend({
  get children(): z.ZodType<CategoryReference[]> { return z.array(categoryReference); },
});
export function decodePublicReference(kind: "categories" | "brands", raw: unknown) {
  if (kind === "brands") return decode(raw, z.array(namedReference));
  function flatten(rows: CategoryReference[], prefix = ""): { id: string; name: string }[] {
    return rows.flatMap(({ id, name, children }) => {
      const label = prefix + name;
      return [{ id, name: label }, ...flatten(children, `${label} / `)];
    });
  }
  return flatten(decode(raw, z.array(categoryReference)));
}

const healthSchema = z.object({ status: z.string(), database: z.string(), redis: z.string(), timestamp: z.iso.datetime() });
export async function getHealth(signal: AbortSignal) {
  return decode(await api.getPublic("/health", signal), healthSchema);
}

const required = z.string().trim().min(1);
export const branchCreate = z.object({ name: required, addressLine1: required, city: required, state: required, postalCode: required });
export const staffInvite = z.object({
  phone: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  roleCode: z.literal("SELLER_STAFF"),
});
export const conversationCreate = z.object({ subject: required, message: required, categoryId: z.uuid().optional(), branchId: z.uuid().optional() });
export const profileUpdate = z.object({
  displayName: required.min(2).max(200), businessEmail: z.email().min(5).max(255), businessPhone: z.string().regex(/^[6-9]\d{9}$/), websiteUrl: z.httpUrl().min(8).max(1000),
}).partial().refine((values) => Object.keys(values).length > 0, { message: "Provide at least one supported field." });

// These write boundaries are not exposed until seller identity and any
// resource-specific prerequisites and permissions can be verified.
export const confirmedWrites = {
  createBranch: (input: z.infer<typeof branchCreate>) => api.write(reads.branches, "POST", "seller", branchCreate.parse(input)),
  inviteStaff: (phone: string) => api.write(reads.team, "POST", "seller", staffInvite.parse({ phone, roleCode: "SELLER_STAFF" })),
  createConversation: (input: z.infer<typeof conversationCreate>) => api.write(reads.support, "POST", "seller", conversationCreate.parse(input)),
  updateProfile: (input: z.infer<typeof profileUpdate>) => api.write(reads.profile, "PATCH", "seller", profileUpdate.parse(input)),
  markAllRead: () => api.write("/notifications/read-all", "PATCH", "seller"),
  markRead: (id: string) => api.write(`/notifications/${z.uuid().parse(id)}/read`, "PATCH", "seller"),
  logoutCurrent: () => api.write("/auth/logout/current", "POST", "seller"),
  logoutAll: () => api.write("/auth/logout-all", "POST", "seller"),
};
