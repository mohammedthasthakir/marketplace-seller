import { guardMockAccess } from "../store";

export const localCatalogueAdapter = {
  getReferences() {
    const state = guardMockAccess({ requireAuth: false });
    return {
      businessLines: state.db.businessLines,
      categories: state.db.categories,
      brands: state.db.brands,
    };
  },
};
