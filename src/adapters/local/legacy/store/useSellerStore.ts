import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createJSONStorage, persist } from "zustand/middleware";
import { branches as initialBranches } from "@/data/branches.mock";
import { inventory as initialInventory } from "@/data/inventory.mock";
import { notifications as initialNotifications } from "@/data/notifications.mock";
import { orders as initialOrders } from "@/data/orders.mock";
import { products as initialProducts } from "@/data/products.mock";
import { sellers } from "@/data/sellers.mock";
import { supportTickets as initialTickets } from "@/data/support.mock";
import { orderService } from "@/services/order.service";
import type {
  AppNotification,
  Branch,
  InventoryItem,
  Order,
  OrderStatus,
  Product,
  Seller,
  SupportTicket,
} from "@/types/domain";

interface SellerState {
  hydrated: boolean;
  seller: Seller;
  activeBranchId: string;
  branches: Branch[];
  products: Product[];
  inventory: InventoryItem[];
  orders: Order[];
  notifications: AppNotification[];
  supportTickets: SupportTicket[];
  preferences: {
    orderAlerts: boolean;
    lowStockAlerts: boolean;
    language: "English" | "தமிழ்";
  };
  setHydrated: (hydrated: boolean) => void;
  setActiveBranch: (branchId: string) => void;
  adjustStock: (productId: string, quantity: number) => void;
  acceptOrder: (orderId: string) => Promise<void>;
  transitionOrder: (orderId: string, status: OrderStatus) => void;
  verifyHandover: (orderId: string) => void;
  rejectOrder: (orderId: string) => void;
  updateBranch: (branchId: string, patch: Partial<Branch>) => void;
  markNotificationsRead: () => void;
  addTicket: (ticket: SupportTicket) => void;
  resetDemo: () => void;
}

const initialState = () => ({
  seller: structuredClone(sellers[0]),
  activeBranchId: "branch-anna-salai",
  branches: structuredClone(initialBranches),
  products: structuredClone(initialProducts),
  inventory: structuredClone(initialInventory),
  orders: structuredClone(initialOrders),
  notifications: structuredClone(initialNotifications),
  supportTickets: structuredClone(initialTickets),
  preferences: {
    orderAlerts: true,
    lowStockAlerts: true,
    language: "English" as const,
  },
});

export const useSellerStore = create<SellerState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      ...initialState(),
      setHydrated: (hydrated) => set({ hydrated }),
      setActiveBranch: (activeBranchId) => set({ activeBranchId }),
      adjustStock: (productId, quantity) => {
        if (!Number.isInteger(quantity) || quantity < 0)
          throw new Error("Stock cannot be negative.");
        set((state) => ({
          inventory: state.inventory.map((item) =>
            item.branchId === state.activeBranchId && item.productId === productId
              ? item.reserved > quantity
                ? (() => {
                    throw new Error("Stock cannot be lower than reserved quantity.");
                  })()
                : { ...item, available: quantity }
              : item,
          ),
          notifications:
            quantity <= 5
              ? [
                  {
                    id: `notice-stock-${productId}-${Date.now()}`,
                    title: "Low stock alert",
                    message: `A product now has ${quantity} units at the active branch.`,
                    read: false,
                    createdAt: new Date().toISOString(),
                  },
                  ...state.notifications,
                ]
              : state.notifications,
        }));
      },
      acceptOrder: async (orderId) => {
        const state = get();
        const order = state.orders.find((item) => item.id === orderId);
        const branch = state.branches.find((item) => item.id === order?.branchId);
        if (!order || !branch) throw new Error("Order or branch not found.");
        const result = await orderService.acceptOrder(
          order,
          state.seller.status,
          branch,
          state.inventory,
        );
        set((current) => ({
          orders: current.orders.map((item) => (item.id === orderId ? result.data.order : item)),
          inventory: result.data.inventory,
          notifications: [
            {
              id: `notice-order-${orderId}-${Date.now()}`,
              title: `Order ${orderId} accepted`,
              message: "Inventory has been reserved. Start processing the demo order.",
              read: false,
              createdAt: new Date().toISOString(),
            },
            ...current.notifications,
          ],
        }));
      },
      transitionOrder: (orderId, status) =>
        set((state) => ({
          orders: state.orders.map((order) =>
            order.id === orderId ? orderService.transition(order, status) : order,
          ),
        })),
      verifyHandover: (orderId) =>
        set((state) => ({
          orders: state.orders.map((order) =>
            order.id === orderId
              ? {
                  ...orderService.transition(order, "picked_up"),
                  logisticsConfirmed: true,
                  timeline: [
                    ...order.timeline,
                    {
                      status: "picked_up",
                      at: "Just now",
                      note: "Demo logistics handover code verified",
                    },
                  ],
                }
              : order,
          ),
        })),
      rejectOrder: (orderId) =>
        set((state) => ({
          orders: state.orders.map((order) =>
            order.id === orderId ? orderService.transition(order, "rejected") : order,
          ),
        })),
      updateBranch: (branchId, patch) =>
        set((state) => ({
          branches: state.branches.map((branch) =>
            branch.id === branchId ? { ...branch, ...patch } : branch,
          ),
        })),
      markNotificationsRead: () =>
        set((state) => ({
          notifications: state.notifications.map((notification) => ({
            ...notification,
            read: true,
          })),
        })),
      addTicket: (ticket) =>
        set((state) => ({ supportTickets: [ticket, ...state.supportTickets] })),
      resetDemo: () => set({ ...initialState(), hydrated: true }),
    }),
    {
      name: "partlane-seller-demo-v1",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        seller: state.seller,
        activeBranchId: state.activeBranchId,
        branches: state.branches,
        products: state.products,
        inventory: state.inventory,
        orders: state.orders,
        notifications: state.notifications,
        supportTickets: state.supportTickets,
        preferences: state.preferences,
      }),
      onRehydrateStorage: () => (state) => state?.setHydrated(true),
    },
  ),
);
