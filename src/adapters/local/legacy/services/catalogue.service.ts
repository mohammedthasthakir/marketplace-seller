import { categories } from "@/data/categories.mock";
import { compatibility } from "@/data/compatibility.mock";
import { masterProducts } from "@/data/products.mock";
import { respond } from "./mock-client";

export const catalogueService = {
  getCategories: () => respond(categories),
  searchProducts: (query: string) => {
    const term = query.trim().toLowerCase();
    return respond(
      masterProducts.filter((item) =>
        [item.name, item.brand, item.partNumber, ...item.oemNumbers]
          .join(" ")
          .toLowerCase()
          .includes(term),
      ),
    );
  },
  getCompatibility: (masterProductId: string) =>
    respond(compatibility.filter((item) => item.masterProductId === masterProductId)),
  requestMasterProduct: (name: string, brand: string, partNumber: string) =>
    respond(
      { id: `request-${Date.now()}`, name, brand, partNumber, status: "requested" as const },
      "Master product request submitted.",
    ),
};
