import { expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { DevelopmentForm } from "./DevelopmentForm";

jest.mock("../../screens/operations/Workspace", () => ({
  Card: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("../../components/ui/EntryLayout", () => ({
  EntryLayout: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("lucide-react-native", () => ({
  AlertCircle: () => null, Check: () => null, ChevronDown: () => null, ChevronRight: () => null, X: () => null,
}));
jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));

it("saves an edited local form and communicates that nothing was sent", async () => {
  const save = jest.fn();
  await render(<DevelopmentForm title="Draft product" fields={[["sku", "Seller SKU"]]} save={save} />);
  await fireEvent.press(screen.getByRole("button", { name: "Draft product" }));
  await fireEvent.changeText(screen.getByLabelText("Seller SKU"), "NEW-SKU");
  await fireEvent.press(screen.getByRole("button", { name: "Save locally" }));
  await waitFor(() => expect(save).toHaveBeenCalledWith({ sku: "NEW-SKU" }));
  await screen.findByText("Saved on this device. Nothing was sent to Partlane.");
});

it("does not discard edits until confirmed", async () => {
  await render(<DevelopmentForm title="Draft product" fields={[["sku", "Seller SKU"]]} save={jest.fn()} />);
  await fireEvent.press(screen.getByRole("button", { name: "Draft product" }));
  await fireEvent.changeText(screen.getByLabelText("Seller SKU"), "NEW-SKU");
  await fireEvent.press(screen.getByRole("button", { name: "Cancel" }));
  await fireEvent.press(screen.getByRole("button", { name: "Keep editing" }));
  expect(screen.getByDisplayValue("NEW-SKU")).toBeTruthy();
});
