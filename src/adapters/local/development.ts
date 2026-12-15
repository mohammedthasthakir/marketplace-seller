import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { z } from "zod";
import { branches } from "./legacy/data/branches.mock";
import { inventory } from "./legacy/data/inventory.mock";
import { notifications } from "./legacy/data/notifications.mock";
import { orders } from "./legacy/data/orders.mock";
import { products } from "./legacy/data/products.mock";
import { settlements } from "./legacy/data/settlements.mock";
import { orderService } from "./legacy/services/order.service";
import type { OrderStatus } from "./legacy/types/domain";

const stamp = () => new Date().toISOString();
const id = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
export const productDraft = z.object({
  name: z.string().trim().min(2).max(180), sku: z.string().trim().min(3).max(32),
  category: z.string().trim().min(2).max(120), brand: z.string().trim().min(2).max(120),
  condition: z.enum(["NEW", "REFURBISHED", "USED"]), price: z.number().positive().max(10000000),
  mrp: z.number().positive().max(10000000), compatibility: z.string().trim().max(500),
}).refine((row) => row.price <= row.mrp, { path: ["price"], message: "Selling price cannot exceed MRP." });
type Product = z.infer<typeof productDraft> & { id: string; image?: string };
type Draft = { id: string; category: string; subject: string; messages: { text: string; at: string }[] };
type Data = {
  products: Product[]; drafts: Draft[]; inventory: typeof inventory; branches: typeof branches; orders: typeof orders;
  notifications: typeof notifications; movements: { id: string; inventoryId: string; change: number; reason: string; at: string }[];
  branch: string; displayName: string; emailAlerts: boolean;
};
const initial = (): Data => ({
  products: products.map((row) => ({ ...row, brand: row.name.split(" ")[0], condition: "NEW", compatibility: "" })),
  drafts: [], inventory, branches, notifications, movements: [], branch: "", displayName: "Partlane Sample Seller", emailAlerts: false,
  orders: orders.map((order, index) => ({ ...order, placedAt: new Date(Date.now() - index * 86400000).toISOString(), acceptanceDeadline: undefined })),
});
const store = create<Data>()(persist(initial, {
  name: "partlane-development-workspace-v1", storage: createJSONStorage(() => AsyncStorage), skipHydration: true,
}));
let loaded: Promise<void> | undefined;
export const useDevelopmentData = store;
export const sampleSettlements = settlements;
export const development = {
  load: () => loaded ??= Promise.resolve(store.persist.rehydrate()).catch((error) => { loaded = undefined; throw error; }),
  selectBranch: (branch: string) => store.setState({ branch }),
  saveProduct: (input: unknown, productId?: string, image?: string) => {
    const values = productDraft.parse(input);
    const all = store.getState().products;
    if (all.some((item) => item.id !== productId && item.sku.toLowerCase() === values.sku.toLowerCase())) throw new Error("This SKU is already in use.");
    const row = { ...values, id: productId ?? id(), image };
    store.setState({ products: productId ? all.map((item) => item.id === productId ? row : item) : [row, ...all] });
    return row;
  },
  stock: (inventoryId: string, quantity: number, note: string) => {
    const change = z.number().int().min(-100000000).max(100000000).refine((n) => n !== 0, "Enter a nonzero quantity.").parse(quantity);
    const reason = z.string().trim().min(3).max(500).parse(note);
    store.setState((state) => {
      const item = state.inventory.find((row) => row.id === inventoryId);
      if (!item || item.available + change < item.reserved) throw new Error("Stock cannot fall below reserved units.");
      return { inventory: state.inventory.map((row) => row.id === inventoryId ? { ...row, available: row.available + change } : row),
        movements: [{ id: id(), inventoryId, change, reason, at: stamp() }, ...state.movements] };
    });
  },
  transition: async (orderId: string, next: OrderStatus) => {
    const state = store.getState();
    const order = state.orders.find((row) => row.id === orderId);
    if (!order) throw new Error("Order not found.");
    if (next === "accepted") {
      const branch = state.branches.find((row) => row.id === order.branchId);
      if (!branch) throw new Error("Branch not found.");
      const localStock = state.inventory.filter((row) => row.branchId === branch.id);
      if (order.lines.some((line) => !localStock.some((row) => row.productId === line.productId))) throw new Error("The branch is missing stock for an item.");
      const { data } = await orderService.acceptOrder(order, "approved", branch, localStock);
      if (store.getState().inventory !== state.inventory || store.getState().orders !== state.orders) throw new Error("The local workspace changed. Review the order before retrying.");
      store.setState({ orders: state.orders.map((row) => row.id === orderId ? data.order : row),
        inventory: state.inventory.map((row) => data.inventory.find((item) => item.id === row.id) ?? row) });
    } else {
      const updated = orderService.transition(order, next);
      updated.timeline = [...order.timeline, { status: next, at: stamp(), note: "Development status changed" }];
      store.setState({ orders: state.orders.map((row) => row.id === orderId ? updated : row) });
    }
  },
  saveDraft: (input: unknown) => {
    const values = z.object({ subject: z.string().trim().min(3).max(200), category: z.enum(["Catalogue", "Orders", "Account", "Other"]), message: z.string().trim().min(1).max(10000) }).parse(input);
    const draft: Draft = { id: id(), category: values.category, subject: values.subject, messages: [{ text: values.message, at: stamp() }] };
    store.setState((state) => ({ drafts: [draft, ...state.drafts] }));
    return draft;
  },
  addDraftMessage: (draftId: string, input: string) => {
    const text = z.string().trim().min(1).max(10000).parse(input);
    store.setState((state) => ({ drafts: state.drafts.map((draft) => draft.id === draftId ? { ...draft, messages: [...draft.messages, { text, at: stamp() }] } : draft) }));
  },
  markRead: (noticeId?: string) => store.setState((state) => ({ notifications: state.notifications.map((row) => !noticeId || row.id === noticeId ? { ...row, read: true } : row) })),
  setProfile: (displayName: string) => store.setState({ displayName: z.string().trim().min(2).max(200).parse(displayName) }),
  setEmail: (emailAlerts: boolean) => store.setState({ emailAlerts }),
};
