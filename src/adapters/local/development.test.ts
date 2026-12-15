import { expect, it } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { adapterFor } from "../adapter-registry";
import { development, useDevelopmentData } from "./development";

it("explicitly selects local adapters for seller and development routes in mock mode", () => {
  expect(adapterFor("seller")).toBe("local");
  expect(adapterFor("development")).toBe("local");
});

it("validates, saves, and rehydrates local product and support drafts separately from live data", async () => {
  await development.load();
  const input = { name: "Development lamp", sku: "TEST-LAMP", brand: "Test brand", category: "Lighting", condition: "NEW",
    price: 500, mrp: 600, compatibility: "Sample vehicle" };
  expect(() => development.saveProduct({ ...input, price: 601 })).toThrow();
  const row = development.saveProduct(input);
  expect(() => development.saveProduct(input)).toThrow("already in use");
  const draft = development.saveDraft({ category: "Catalogue", subject: "Fictional issue", message: "Initial draft" });
  development.addDraftMessage(draft.id, "Local reply");
  development.stock("inv-001", 2, "Sample goods received");
  expect(useDevelopmentData.getState().inventory.find((item) => item.id === "inv-001")?.available).toBe(14);
  expect(await AsyncStorage.getItem("partlane-development-workspace-v1")).toContain(row.id);
  await useDevelopmentData.persist.rehydrate();
  expect(useDevelopmentData.getState().drafts[0].messages).toHaveLength(2);
  expect(useDevelopmentData.getState().products[0].sku).toBe(input.sku);
});
