export type SellerStatus =
  | "approved"
  | "under_review"
  | "additional_info_required"
  | "rejected"
  | "restricted"
  | "suspended";

export type OrderStatus =
  | "new"
  | "accepted"
  | "processing"
  | "packed"
  | "ready_for_pickup"
  | "picked_up"
  | "completed"
  | "rejected"
  | "cancelled";

export type EntityStatus = "active" | "inactive" | "pending" | "approved" | "rejected";

export interface Seller {
  id: string;
  name: string;
  phone: string;
  email: string;
  status: SellerStatus;
  shopId: string;
}

export interface Shop {
  id: string;
  sellerId: string;
  name: string;
  gstin: string;
  rating: number;
}

export interface Branch {
  id: string;
  shopId: string;
  name: string;
  code: string;
  address: string;
  phone: string;
  enabled: boolean;
  acceptingOrders: boolean;
  pickupAvailable: boolean;
}

export interface Category {
  id: string;
  name: string;
  parentId?: string;
}

export interface Compatibility {
  id: string;
  masterProductId: string;
  make: string;
  model: string;
  yearRange: string;
}

export interface MasterProduct {
  id: string;
  categoryId: string;
  name: string;
  brand: string;
  partNumber: string;
  oemNumbers: string[];
  status: "verified" | "requested";
}

export interface Product {
  id: string;
  masterProductId: string;
  sellerId: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  mrp: number;
  status: EntityStatus;
  initials: string;
}

export interface InventoryItem {
  id: string;
  branchId: string;
  productId: string;
  available: number;
  reserved: number;
  lowStockThreshold: number;
}

export interface OrderLine {
  productId: string;
  name: string;
  sku: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  branchId: string;
  status: OrderStatus;
  paymentStatus: "paid" | "cod";
  area: string;
  placedAt: string;
  acceptanceDeadline?: string;
  lines: OrderLine[];
  amount: number;
  logisticsConfirmed: boolean;
  timeline: Array<{ status: OrderStatus; at: string; note: string }>;
}

export interface ReturnRequest {
  id: string;
  orderId: string;
  type: "return" | "replacement" | "refund";
  reason: string;
  status: "action_required" | "under_review" | "resolved";
}

export interface Settlement {
  id: string;
  gross: number;
  commission: number;
  tax: number;
  adjustments: number;
  net: number;
  status: "processing" | "paid";
}

export interface Promotion {
  id: string;
  name: string;
  discountPercent: number;
  productIds: string[];
  branchIds: string[];
  status: "scheduled" | "active" | "expired";
}

export interface Review {
  id: string;
  type: "product" | "shop";
  rating: number;
  author: string;
  comment: string;
  response?: string;
}

export interface StaffMember {
  id: string;
  name: string;
  phone: string;
  role: string;
  branchIds: string[];
  permissions: string[];
  status: "active" | "invited" | "inactive";
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  subject: string;
  category: string;
  status: "open" | "in_progress" | "resolved" | "closed";
  priority: "normal" | "high" | "escalated";
  createdAt: string;
}

export interface ServiceResult<T> {
  data: T;
  message?: string;
}

export class ServiceError extends Error {
  constructor(
    message: string,
    readonly code: string,
  ) {
    super(message);
    this.name = "ServiceError";
  }
}
