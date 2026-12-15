export const primary = [
  ["dashboard", "Home"], ["orders", "Orders"], ["catalogue", "Catalogue"], ["inventory", "Inventory"], ["more", "More"],
] as const;

type Panel = [title: string, description: string];
type Module = { title: string; subtitle: string; section: string; contract: string; panels: Panel[] };

export const modules = {
  dashboard: { title: "Dashboard", subtitle: "A view of your seller operations.", section: "Workspace", contract: "Dashboard metrics and catalogue analytics response fields.", panels: [
    ["Sales", "Revenue and trends for the selected period."], ["Orders", "Order counts by server status."], ["Available earnings", "Amounts available to your seller account."], ["Inventory alerts", "Low or unavailable stock."], ["Recent orders", "Recently received orders across your branches."], ["Pending actions", "Actions returned by Partlane."],
  ] },
  catalogue: { title: "Master catalogue", subtitle: "Find Partlane products to sell through your own offers.", section: "Workspace", contract: "Authenticated products, search results, and pagination metadata.", panels: [["Master products", "Search the shared Partlane catalogue. Product creation and image moderation are platform-managed."]] },
  offers: { title: "Seller offers", subtitle: "Manage prices, policies and moderation for your listings.", section: "Workspace", contract: "Offer list records, editable fields, condition values and allowed lifecycle transitions.", panels: [["Offers", "Draft, submitted and published listings are shown only as returned by the API."]] },
  branches: { title: "Branches", subtitle: "Manage locations, service availability and operating hours.", section: "Workspace", contract: "Branch records, hours, business-line and holiday DTOs, and available branch transitions.", panels: [["Branch directory", "Review your locations and primary branch."], ["Operating schedules", "Maintain business lines, hours and holidays."]] },
  inventory: { title: "Inventory", subtitle: "Track available stock, reservations and adjustment requests.", section: "Workspace", contract: "Inventory quantity semantics, movements response and branch status filters.", panels: [["Available and reserved stock", "Stock changes are signed deltas. The server remains authoritative for reservations."], ["Adjustments and movements", "Pending requests are separate from completed stock movements."]] },
  team: { title: "Team", subtitle: "Manage seller staff and access.", section: "Account", contract: "Membership records, invite result, and updateable role and status values.", panels: [["Members", "Staff invitations and activation are controlled by Partlane."]] },
  orders: { title: "Orders", subtitle: "Review, process and fulfil your seller orders.", section: "Fulfilment", contract: "Order records, accepted status values, line quantities, and available transition rules.", panels: [["Order queue", "See incoming and in-progress orders, with server pagination."], ["Shipments", "Sellers request dispatch; courier booking and delivery are managed by the platform."]] },
  returns: { title: "Returns and inspection", subtitle: "Respond to requests and record received stock.", section: "Fulfilment", contract: "Return rows and item IDs, current workflow states, and permitted quantity bounds.", panels: [["Return queue", "Review or reject return requests before inspection."], ["Inspection", "Record received, refundable and restockable units. Inspection does not execute a refund."]] },
  earnings: { title: "Earnings", subtitle: "Review earnings, commissions and financial holds.", section: "Finance", contract: "Earnings amounts and currency, hold rows and the server export media type and disposition.", panels: [["Earnings history", "Amounts are shown in the currency returned by the API."], ["Commission", "View the server-calculated commission."], ["Financial holds", "Held earnings are not paid balances."]] },
  settlements: { title: "Settlements", subtitle: "View settlement periods, amounts and transaction references.", section: "Finance", contract: "Settlement records, line items, currency and status values.", panels: [["Settlement history", "Pending or held settlements are not represented as paid."]] },
  payouts: { title: "Payout profiles", subtitle: "Review masked payout details and profile history.", section: "Finance", contract: "Verified seller ID, provider codes, profile records and external verification status.", panels: [["Payout accounts", "Use an external beneficiary reference. Never enter a full bank account number."], ["Profile history", "Review server-recorded profile changes."]] },
  tax: { title: "Tax registrations", subtitle: "Manage GST registrations and branch mapping.", section: "Finance", contract: "Verified seller ID, registration and branch-mapping response fields and payload.", panels: [["GST registrations", "Partlane verifies registrations after they are submitted."], ["Branch mapping", "Link registrations to eligible branches."]] },
  support: { title: "Support", subtitle: "Start and follow conversations with Partlane.", section: "Account", contract: "Conversation and message records, supported categories, attachment signing and download responses.", panels: [["Conversations", "View messages, read status and attachments."]] },
  notifications: { title: "Notifications", subtitle: "Review your seller inbox and delivery preferences.", section: "Account", contract: "Inbox records, unread count format and notification preference keys.", panels: [["Inbox", "Review unread messages and account notices."], ["Preferences", "Push is not configured. No device token will be registered."]] },
  profile: { title: "Seller profile", subtitle: "Manage public business contact information.", section: "Account", contract: "Profile response and authoritative workspace identity.", panels: [["Business identity", "Legal identity is read-only. Only supported contact fields can be updated."]] },
  security: { title: "Security and sessions", subtitle: "Review access to your seller account.", section: "Account", contract: "Session records, password-change DTO, MFA status and recovery-code response.", panels: [["Active sessions", "Review and revoke recognized sessions."], ["Multi-factor authentication", "Manage MFA and view recovery codes only when returned by the server."]] },
  settings: { title: "Application settings", subtitle: "App information, connection and account preferences.", section: "Account", contract: "", panels: [] },
  more: { title: "More", subtitle: "Find your operations, finance and account tools.", section: "Workspace", contract: "", panels: [] },
  reviews: { title: "Reviews", subtitle: "Review buyer feedback for your catalogue.", section: "Workspace", contract: "Seller review fields and pagination metadata.", panels: [["Buyer feedback", "Reviews are read-only in the seller application."]] },
} satisfies Record<string, Module>;
export type Area = keyof typeof modules;

export const detailPanels = {
  orders: [["Order summary", "Items, permitted customer details, payment and order history."], ["Fulfilment", "Accept or reject, prepare, pack and mark ready for pickup only when the server allows it."], ["Shortages and shipments", "A quantity change is a request, not an approval. Dispatch does not mean delivery."]],
  branches: [["Location details", "Address, contact information and primary-branch status."], ["Branch operations", "Operating hours, holidays, business lines, and service radius."]],
  offers: [["Offer details", "Pricing, SKU and after-sales policy."], ["Moderation", "Submission, pause, resume and archive depend on current server state."]],
  settlements: [["Settlement breakdown", "Amounts, currency, status, transaction references and line items."]],
  support: [["Conversation", "Read the message history, send a reply, and view permitted attachments."]],
} satisfies Partial<Record<Area, Panel[]>>;
export type DetailArea = keyof typeof detailPanels;
