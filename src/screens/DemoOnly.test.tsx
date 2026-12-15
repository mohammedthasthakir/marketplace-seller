import { afterEach, expect, it, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import { Text as MockText } from "react-native";
import { DemoOnly } from "./DemoOnly";

jest.mock("../config/app-config", () => ({
  APP_CONFIG: { get dataMode() { return process.env.EXPO_PUBLIC_DATA_MODE; } },
}));
jest.mock("expo-router", () => ({
  Redirect: ({ href }: { href: string }) => <MockText>{`redirect:${href}`}</MockText>,
}));

afterEach(() => { process.env.EXPO_PUBLIC_DATA_MODE = "MOCK"; });

it("redirects demo-only deep links in remote mode", async () => {
  process.env.EXPO_PUBLIC_DATA_MODE = "REMOTE";
  await render(<DemoOnly redirect="/sign-in"><MockText>Fictional data</MockText></DemoOnly>);
  expect(screen.getByText("redirect:/sign-in")).toBeTruthy();
  expect(screen.queryByText("Fictional data")).toBeNull();
});

it("keeps demo-only screens available in mock mode", async () => {
  await render(<DemoOnly redirect="/sign-in"><MockText>Fictional data</MockText></DemoOnly>);
  expect(screen.getByText("Fictional data")).toBeTruthy();
});
