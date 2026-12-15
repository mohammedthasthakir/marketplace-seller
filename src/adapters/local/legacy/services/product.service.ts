import { products } from "@/data/products.mock";
import type { Product, SellerStatus } from "@/types/domain";
import { ServiceError } from "@/types/domain";
import { respond } from "./mock-client";

export const productService = {
  getProducts: () => respond(products),
  createProduct: (input: Omit<Product, "id" | "status">) =>
    respond(
      { ...input, id: `product-${Date.now()}`, status: "pending" as const },
      "Product submitted for demo approval.",
    ),
  updateProduct: (product: Product, patch: Partial<Product>) =>
    respond({ ...product, ...patch }, "Product updated."),
  activateProduct: async (product: Product, sellerStatus: SellerStatus) => {
    if (sellerStatus !== "approved")
      throw new ServiceError(
        "Seller approval is required to activate products.",
        "SELLER_NOT_APPROVED",
      );
    return respond({ ...product, status: "active" as const }, "Product activated.");
  },
};
