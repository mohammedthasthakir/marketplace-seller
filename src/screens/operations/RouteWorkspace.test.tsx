import { afterEach, expect, it, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import { Text as MockText } from "react-native";
import { RouteWorkspace } from "./RouteWorkspace";

jest.mock("../../config/app-config", () => ({
  APP_CONFIG: { get dataMode() { return process.env.EXPO_PUBLIC_DATA_MODE; } },
}));
jest.mock("expo-router", () => ({ router: { replace: jest.fn() } }));
jest.mock("../../features/workspace/Workspace", () => ({
  MockWorkspace: ({ area, id }: { area: string; id?: string }) => <MockText>{`mock:${area}:${id ?? ""}`}</MockText>,
}));
jest.mock("./Workspace", () => ({
  Workspace: ({ area, record, detail, create }: { area: string; record?: string; detail?: string; create?: boolean }) =>
    <MockText>{`remote:${area}:${record ?? ""}:${detail ?? ""}:${Boolean(create)}`}</MockText>,
}));
jest.mock("../Entry", () => ({
  Shell: ({ children }: { children: React.ReactNode }) => children,
  Notice: ({ text }: { text: string }) => <MockText>{text}</MockText>,
  Action: ({ label }: { label: string }) => <MockText>{label}</MockText>,
}));

afterEach(() => { process.env.EXPO_PUBLIC_DATA_MODE = "MOCK"; });

it("routes seller lists, details and offer creation to remote screens", async () => {
  process.env.EXPO_PUBLIC_DATA_MODE = "REMOTE";
  const view = await render(<RouteWorkspace area="orders" id="order-id" />);
  expect(screen.getByText("remote:orders:order-id:orders:false")).toBeTruthy();
  await view.rerender(<RouteWorkspace area="offers" id="new" />);
  expect(screen.getByText("remote:offers:new::true")).toBeTruthy();
  await view.rerender(<RouteWorkspace area="inventory" />);
  expect(screen.getByText("remote:inventory:::false")).toBeTruthy();
});

it("does not display mock shipments in remote mode", async () => {
  process.env.EXPO_PUBLIC_DATA_MODE = "REMOTE";
  await render(<RouteWorkspace area="shipments" />);
  expect(screen.getByText("Open an order to view or request its shipments.")).toBeTruthy();
});

it("keeps local records available in mock mode", async () => {
  await render(<RouteWorkspace area="orders" id="demo-order" />);
  expect(screen.getByText("mock:orders:demo-order")).toBeTruthy();
});
