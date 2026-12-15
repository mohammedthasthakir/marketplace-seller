export type ScenarioId = "NORMAL" | "HIGH_VOLUME" | "EMPTY" | "PERMISSION_DENIED" | "OFFLINE";
export type SellerRole = "OWNER" | "SELLER_STAFF";
export type Condition = "NEW" | "REFURBISHED" | "USED";
export type OfferStatus = "DRAFT" | "PENDING_REVIEW" | "ACTIVE" | "PAUSED" | "REJECTED" | "ARCHIVED";
export type BranchStatus = "DRAFT" | "ACTIVE" | "INACTIVE" | "SUSPENDED" | "CLOSED";
export type WeekDay = "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY" | "SUNDAY";
export type OrderStatus =
  | "PENDING_SELLER_ACCEPTANCE"
  | "ACCEPTED"
  | "PROCESSING"
  | "PACKED"
  | "READY_FOR_PICKUP"
  | "PARTIALLY_FULFILLED"
  | "SHIPPED"
  | "DELIVERED"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED";
export type ShipmentStatus =
  | "PENDING"
  | "BOOKING_REQUESTED"
  | "BOOKING_FAILED"
  | "PICKED_UP"
  | "IN_TRANSIT"
  | "DELIVERED";
export type ReturnStatus = "REQUESTED" | "APPROVED" | "INSPECTED" | "NO_REFUND_REQUIRED" | "REJECTED";
export type SimulatedRefundStatus = "NOT_INITIATED" | "SIMULATED_PENDING" | "SIMULATED_PROCESSED" | "NOT_APPLICABLE";
export type SettlementStatus = "DRAFT" | "PROCESSING" | "APPROVED" | "PAYOUT_PENDING" | "PAID" | "FAILED";
export type HoldStatus = "ACTIVE" | "RELEASED" | "CONSUMED";
export type StaffStatus = "ACTIVE" | "INVITED" | "INACTIVE" | "REVOKED";
export type NotificationChannel = "IN_APP" | "EMAIL" | "SMS" | "PUSH";
export type NotificationCategory = "TRANSACTIONAL" | "SECURITY" | "MARKETING" | "SUPPORT" | "SYSTEM";
export type SupportStatus = "OPEN" | "WAITING_FOR_SUPPORT" | "WAITING_FOR_SELLER" | "RESOLVED" | "CLOSED";

export interface DemoMeta {
  isDemoData: true;
  demoLabel: "DEVELOPMENT DATA";
}

export interface BusinessLineRef {
  id: string;
  code: string;
  name: string;
  description: string;
}

export interface CategoryRecord extends DemoMeta {
  id: string;
  code: string;
  name: string;
  businessLineCode: string;
}

export interface BrandRecord extends DemoMeta {
  id: string;
  name: string;
  country: string;
}

export interface ProductRecord extends DemoMeta {
  id: string;
  name: string;
  sku: string;
  oemPartNumber: string;
  hsnCode: string;
  gstPercent: 18 | 28;
  categoryId: string;
  brandId: string;
  businessLineCode: string;
  condition: Condition;
  price: number;
  mrp: number;
  compatibility: string;
  description: string;
  status: "ACTIVE" | "DRAFT";
  imageUri?: string;
  imageLabel: string;
  updatedAt: string;
}

export interface OfferRecord extends DemoMeta {
  id: string;
  productId: string;
  branchIds: string[];
  sellerSku: string;
  titleOverride?: string;
  condition: Condition;
  price: number;
  compareAtPrice: number;
  discountPercent: number;
  currency: "INR";
  status: OfferStatus;
  startDate: string;
  endDate: string;
  returnWindowDays: number;
  replacementWindowDays: number;
  warrantyMonths: number;
  notes?: string;
  updatedAt: string;
}

export interface OperatingHourEntry {
  dayOfWeek: WeekDay;
  isClosed: boolean;
  opensAt: string;
  closesAt: string;
}

export interface BranchHoliday {
  id: string;
  holidayDate: string;
  reason: string;
  isClosed: boolean;
  opensAt?: string;
  closesAt?: string;
}

export interface BranchRecord extends DemoMeta {
  id: string;
  branchCode: string;
  name: string;
  status: BranchStatus;
  isPrimary: boolean;
  acceptsOrders: boolean;
  phone: string;
  email: string;
  addressLine1: string;
  locality: string;
  city: string;
  state: string;
  postalCode: string;
  countryCode: "IN";
  latitude: number;
  longitude: number;
  deliveryRadiusM: number;
  defaultPackageWeightKg: number;
  defaultPackageLengthCm: number;
  defaultPackageBreadthCm: number;
  defaultPackageHeightCm: number;
  businessLineCodes: string[];
  operatingHours: OperatingHourEntry[];
  holidays: BranchHoliday[];
}

export interface StockMovement {
  id: string;
  inventoryId: string;
  branchId: string;
  movementType: "OPENING_STOCK" | "STOCK_RECEIVED" | "MANUAL_ADJUSTMENT" | "ORDER_RESERVED" | "RETURN_RESTOCK";
  quantityChange: number;
  quantityAfter: number;
  reason: string;
  createdAt: string;
}

export interface InventoryAdjustmentRequest extends DemoMeta {
  id: string;
  inventoryId: string;
  branchId: string;
  quantityChange: number;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
}

export interface InventoryRecord extends DemoMeta {
  id: string;
  branchId: string;
  productId: string;
  offerId?: string;
  quantityOnHand: number;
  quantityReserved: number;
  lowStockThreshold: number;
  priceOverride: number | null;
  compareAtPriceOverride: number | null;
  sellerConfirmationRequired: boolean;
  updatedAt: string;
}

export interface StaffMemberRecord extends DemoMeta {
  id: string;
  name: string;
  email: string;
  phone: string;
  roleCode: SellerRole;
  status: StaffStatus;
  branchIds: string[];
  invitedAt: string;
  joinedAt: string | null;
}

export interface OrderLineItem {
  id: string;
  productId: string;
  productName: string;
  sellerSku: string;
  condition: Condition;
  orderedQuantity: number;
  acceptedQuantity: number;
  fulfilledQuantity: number;
  unitPrice: number;
  taxAmount: number;
  lineTotal: number;
}

export interface OrderChangeRequest {
  id: string;
  reason: string;
  status: "PENDING_CUSTOMER_CONFIRMATION" | "APPROVED" | "REJECTED";
  proposedItems: { orderItemId: string; proposedQuantity: number }[];
  createdAt: string;
}

export interface TimelineEvent {
  id: string;
  status: string;
  actor: string;
  note: string;
  at: string;
}

export interface OrderRecord extends DemoMeta {
  id: string;
  orderNumber: string;
  branchId: string;
  customerName: string;
  customerWorkshop: string;
  customerPhoneMasked: string;
  deliveryAddress: string;
  deliveryCity: string;
  deliveryPostalCode: string;
  status: OrderStatus;
  paymentStatus: "PAID" | "PARTIALLY_REFUNDED" | "REFUND_INITIATED";
  currency: "INR";
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  deliveryFee: number;
  grandTotal: number;
  rejectionReason?: string;
  rejectionIdempotencyKey?: string;
  items: OrderLineItem[];
  changeRequests: OrderChangeRequest[];
  timeline: TimelineEvent[];
  createdAt: string;
}

export interface ShipmentRecord extends DemoMeta {
  id: string;
  shipmentNumber: string;
  orderId: string;
  orderNumber: string;
  branchId: string;
  status: ShipmentStatus;
  simulatedCarrier: string;
  trackingNumber: string;
  weightKg: number;
  lengthCm: number;
  breadthCm: number;
  heightCm: number;
  items: { orderItemId: string; productName: string; quantity: number }[];
  estimatedPickupAt: string;
  estimatedDeliveryAt: string;
  failureReason?: string;
  timeline: TimelineEvent[];
  createdAt: string;
}

export interface ReturnItemRecord {
  id: string;
  orderItemId: string;
  productName: string;
  sellerSku: string;
  requestedQuantity: number;
  approvedQuantity: number | null;
  receivedQuantity: number | null;
  refundableQuantity: number | null;
  restockableQuantity: number | null;
  inspectionNote?: string;
}

export interface ReturnRecord extends DemoMeta {
  id: string;
  returnNumber: string;
  orderId: string;
  orderNumber: string;
  branchId: string;
  customerName: string;
  reason: string;
  decisionReason?: string;
  status: ReturnStatus;
  simulatedRefundStatus: SimulatedRefundStatus;
  estimatedRefundAmount: number;
  items: ReturnItemRecord[];
  timeline: TimelineEvent[];
  createdAt: string;
}

export interface SettlementRecord extends DemoMeta {
  id: string;
  settlementNumber: string;
  periodStart: string;
  periodEnd: string;
  status: SettlementStatus;
  currency: "INR";
  grossAmount: number;
  commissionAmount: number;
  taxAmount: number;
  adjustments: number;
  netAmount: number;
  payoutReference?: string;
  paidAt: string | null;
  orderNumbers: string[];
  createdAt: string;
}

export interface FinancialHoldRecord extends DemoMeta {
  id: string;
  holdNumber: string;
  orderId: string;
  orderNumber: string;
  reason: string;
  reasonDetails: string;
  status: HoldStatus;
  currency: "INR";
  amount: number;
  createdAt: string;
  expiresAt: string;
}

export interface PayoutProfileRecord extends DemoMeta {
  id: string;
  providerCode: string;
  beneficiaryReference: string;
  accountHolderName: string;
  maskedAccountNumber: string;
  bankIfsc: string;
  isDefault: boolean;
  isActive: boolean;
  simulatedVerification: "SIMULATED_VERIFIED" | "PENDING_DEMO_CHECK";
  createdAt: string;
}

export interface GstRegistrationRecord extends DemoMeta {
  id: string;
  gstin: string;
  gstinLastFour: string;
  stateCode: string;
  legalName: string;
  effectiveFrom: string;
  effectiveTo?: string;
  simulatedStatus: "SIMULATED_VERIFIED" | "PENDING_DEMO_REVIEW";
  mappedBranchIds: string[];
  createdAt: string;
}

export interface SupportAttachment {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  simulatedStatus: "SIMULATED_ATTACHED";
}

export interface SupportMessage {
  id: string;
  sender: "SELLER" | "PARTLANE_SUPPORT_SIM";
  senderName: string;
  content: string;
  attachments: SupportAttachment[];
  createdAt: string;
}

export interface SupportConversationRecord extends DemoMeta {
  id: string;
  ticketNumber: string;
  category: "Orders & Fulfilment" | "Catalogue & Offers" | "Settlements & GST" | "Account & Branches";
  subject: string;
  branchId?: string;
  status: SupportStatus;
  unreadBySeller: boolean;
  draftReply: string;
  messages: SupportMessage[];
  updatedAt: string;
}

export interface NotificationRecord extends DemoMeta {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
  routeHint?: string;
}

export interface NotificationPreferenceRecord {
  channel: NotificationChannel;
  category: NotificationCategory;
  enabled: boolean;
}

export interface ReviewRecord extends DemoMeta {
  id: string;
  orderNumber: string;
  productName: string;
  rating: number;
  reviewerName: string;
  body: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface SellerSessionRecord extends DemoMeta {
  id: string;
  deviceName: string;
  platform: "WEB" | "ANDROID" | "IOS";
  locationLabel: string;
  isCurrent: boolean;
  lastUsedAt: string;
  expiresAt: string;
}

export interface SellerProfileRecord extends DemoMeta {
  sellerId: string;
  sellerCode: string;
  businessName: string;
  displayName: string;
  legalType: "INDIVIDUAL" | "SOLE_PROPRIETORSHIP" | "PARTNERSHIP" | "LIMITED_LIABILITY_PARTNERSHIP" | "PRIVATE_LIMITED" | "PUBLIC_LIMITED" | "OTHER";
  legalBusinessName: string;
  businessEmail: string;
  businessPhone: string;
  websiteUrl: string;
  gstDeclaration: "REGISTERED" | "EXEMPT" | "NOT_REGISTERED";
  simulatedKycStatus: "SIMULATED_APPROVED";
  status: "APPROVED";
}

export interface OnboardingKycDoc {
  requirementId: string;
  code: string;
  name: string;
  required: boolean;
  status: "MISSING" | "SIMULATED_UPLOADED" | "SIMULATED_VERIFIED";
  fileName?: string;
  uploadedAt?: string;
}

export interface OnboardingDraftState extends DemoMeta {
  applicationId: string;
  status: "DRAFT" | "SUBMITTED_UNDER_DEMO_REVIEW" | "SIMULATED_APPROVED" | "SIMULATED_REJECTED";
  businessName: string;
  displayName: string;
  legalBusinessName: string;
  legalType: SellerProfileRecord["legalType"];
  businessEmail: string;
  businessPhone: string;
  websiteUrl: string;
  businessLineCodes: string[];
  gstDeclaration: "REGISTERED" | "EXEMPT" | "NOT_REGISTERED";
  gstin: string;
  addressLine1: string;
  locality: string;
  city: string;
  state: string;
  postalCode: string;
  beneficiaryReference: string;
  accountHolderName: string;
  maskedAccountNumber: string;
  bankIfsc: string;
  kycDocuments: OnboardingKycDoc[];
  agreementViewed: boolean;
  agreementAccepted: boolean;
  agreementAcceptedAt: string | null;
  submittedAt: string | null;
}

export const DEMO_META: DemoMeta = { isDemoData: true, demoLabel: "DEVELOPMENT DATA" };

export const WEEK_DAYS: WeekDay[] = [
  "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY",
];

export function padId(prefix: string, index: number): string {
  return `${prefix}-${String(index).padStart(3, "0")}`;
}

export function makeMockId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatInr(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `₹${safe.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return iso.slice(0, 10);
}

export function availableStock(item: Pick<InventoryRecord, "quantityOnHand" | "quantityReserved">): number {
  return Math.max(0, item.quantityOnHand - item.quantityReserved);
}

export function buildEarningsCsv(orders: OrderRecord[]): string {
  const header = "data_origin,order_number,date,status,subtotal_inr,tax_inr,commission_sim_inr,net_payable_sim_inr";
  const rows = orders
    .filter((o) => !["REJECTED", "CANCELLED"].includes(o.status))
    .map((o) => {
      const commission = Math.round(o.subtotal * 0.08 * 100) / 100;
      const net = Math.round((o.grandTotal - commission) * 100) / 100;
      return ["DEMO_SIMULATED", o.orderNumber, o.createdAt.slice(0, 10), o.status, o.subtotal, o.taxTotal, commission, net].join(",");
    });
  return [header, ...rows].join("\n");
}
