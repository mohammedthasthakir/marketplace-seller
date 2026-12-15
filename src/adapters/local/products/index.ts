import { z } from "zod";
import { ApiError } from "../../../api/client";
import { availableStock, DEMO_META, makeMockId } from "../../../mocks/factories";
import { guardMockAccess } from "../store";

export const productFormSchema = z.object({
  name: z.string().trim().min(3, "Product name must be at least 3 characters.").max(180),
  sku: z.string().trim().min(3, "SKU must be at least 3 characters.").max(40),
  oemPartNumber: z.string().trim().min(3, "OEM part number is required.").max(60),
  hsnCode: z.string().trim().regex(/^\d{4,8}$/, "Enter a 4–8 digit HSN code."),
  gstPercent: z.union([z.literal(18), z.literal(28)]),
  categoryId: z.string().min(1, "Select a category."),
  brandId: z.string().min(1, "Select a brand."),
  businessLineCode: z.string().min(1, "Select a business line."),
  condition: z.enum(["NEW", "REFURBISHED", "USED"]),
  price: z.number().positive("Price must be greater than zero.").max(10_000_000),
  mrp: z.number().positive("MRP must be greater than zero.").max(10_000_000),
  compatibility: z.string().trim().min(3, "Enter vehicle compatibility details.").max(400),
  description: z.string().trim().min(5, "Enter a short product description.").max(2000),
  status: z.enum(["ACTIVE", "DRAFT"]),
  imageUri: z.string().optional(),
}).refine((v) => v.price <= v.mrp, { path: ["price"], message: "Selling price cannot exceed MRP." });

export const localProductsAdapter = {
  list(filters?: { search?: string; categoryId?: string; brandId?: string; businessLineCode?: string; status?: "ALL" | "ACTIVE" | "DRAFT" }) {
    const state = guardMockAccess();
    const q = filters?.search?.trim().toLowerCase() ?? "";
    return state.db.products
      .filter((p) => {
        if (filters?.categoryId && p.categoryId !== filters.categoryId) return false;
        if (filters?.brandId && p.brandId !== filters.brandId) return false;
        if (filters?.businessLineCode && p.businessLineCode !== filters.businessLineCode) return false;
        if (filters?.status && filters.status !== "ALL" && p.status !== filters.status) return false;
        if (q && !`${p.name} ${p.sku} ${p.oemPartNumber} ${p.compatibility}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .map((product) => {
        const stockRows = state.db.inventory.filter(
          (inv) => inv.productId === product.id && (!state.activeBranchId || inv.branchId === state.activeBranchId)
        );
        const totalAvailable = stockRows.reduce((sum, r) => sum + availableStock(r), 0);
        return {
          ...product,
          categoryName: state.db.categories.find((c) => c.id === product.categoryId)?.name ?? "Uncategorized",
          brandName: state.db.brands.find((b) => b.id === product.brandId)?.name ?? "Generic",
          totalAvailable,
        };
      });
  },
  getById(productId: string) {
    const state = guardMockAccess();
    const product = state.db.products.find((p) => p.id === productId);
    if (!product) throw new ApiError("Product not found.", 404);
    const stockRows = state.db.inventory.filter((inv) => inv.productId === productId);
    const offers = state.db.offers.filter((off) => off.productId === productId);
    return {
      product,
      category: state.db.categories.find((c) => c.id === product.categoryId),
      brand: state.db.brands.find((b) => b.id === product.brandId),
      stockRows,
      offers,
    };
  },
  create(input: z.infer<typeof productFormSchema>, openingStock = 0) {
    const state = guardMockAccess();
    const parsed = productFormSchema.parse(input);
    z.number().int().nonnegative().max(100_000).parse(openingStock);
    const category = state.db.categories.find((row) => row.id === parsed.categoryId);
    if (!category || category.businessLineCode !== parsed.businessLineCode || !state.db.brands.some((row) => row.id === parsed.brandId)) {
      throw new ApiError("Choose a valid brand and a category in the selected business line.", 400);
    }
    if (state.db.products.some((p) => p.sku.toLowerCase() === parsed.sku.toLowerCase())) {
      throw new ApiError("A product with this SKU already exists.", 409);
    }
    const created = {
      ...DEMO_META,
      ...parsed,
      id: makeMockId("prod"),
      imageLabel: parsed.sku.slice(0, 6).toUpperCase(),
      updatedAt: new Date().toISOString(),
    };
    const targetBranch = state.activeBranchId || state.db.branches[0]?.id;
    state.mutateDb((db) => ({
      ...db,
      products: [created, ...db.products],
      inventory: targetBranch
        ? [
            {
              ...DEMO_META,
              id: makeMockId("inv"),
              branchId: targetBranch,
              productId: created.id,
              quantityOnHand: openingStock,
              quantityReserved: 0,
              lowStockThreshold: 5,
              priceOverride: null,
              compareAtPriceOverride: null,
              sellerConfirmationRequired: false,
              updatedAt: created.updatedAt,
            },
            ...db.inventory,
          ]
        : db.inventory,
    }));
    return created;
  },
  update(productId: string, input: z.infer<typeof productFormSchema>) {
    const state = guardMockAccess();
    const parsed = productFormSchema.parse(input);
    if (!state.db.categories.some((row) => row.id === parsed.categoryId && row.businessLineCode === parsed.businessLineCode) ||
      !state.db.brands.some((row) => row.id === parsed.brandId)) throw new ApiError("Choose a valid brand and a category in the selected business line.", 400);
    if (!state.db.products.some((p) => p.id === productId)) throw new ApiError("Product not found.", 404);
    if (state.db.products.some((p) => p.id !== productId && p.sku.toLowerCase() === parsed.sku.toLowerCase())) {
      throw new ApiError("Another product already uses this SKU.", 409);
    }
    const updatedAt = new Date().toISOString();
    state.mutateDb((db) => ({
      ...db,
      products: db.products.map((p) => (p.id === productId ? { ...p, ...parsed, updatedAt } : p)),
    }));
    return this.getById(productId).product;
  },
  deleteDraft(productId: string) {
    const state = guardMockAccess();
    const target = state.db.products.find((p) => p.id === productId);
    if (!target) throw new ApiError("Product not found.", 404);
    if (target.status !== "DRAFT") throw new ApiError("Only DRAFT products can be deleted.", 409);
    if (state.db.offers.some((row) => row.productId === productId) || state.db.orders.some((row) => row.items.some((item) => item.productId === productId))) {
      throw new ApiError("This draft is linked to an order or offer and cannot be deleted.", 409);
    }
    state.mutateDb((db) => ({
      ...db,
      products: db.products.filter((p) => p.id !== productId),
      inventory: db.inventory.filter((i) => i.productId !== productId),
      movements: db.movements.filter((row) => !db.inventory.some((entry) => entry.id === row.inventoryId && entry.productId === productId)),
      adjustmentRequests: db.adjustmentRequests.filter((row) => !db.inventory.some((entry) => entry.id === row.inventoryId && entry.productId === productId)),
    }));
  },
};
