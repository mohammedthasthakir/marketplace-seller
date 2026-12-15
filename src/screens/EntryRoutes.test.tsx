import { afterEach, expect, it, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react-native";
import { Text as MockText } from "react-native";
import Index from "../../app/index";
import SignIn from "../../app/sign-in";
import Apply from "../../app/apply";

jest.mock("../config/app-config", () => ({
  APP_CONFIG: { get dataMode() { return process.env.EXPO_PUBLIC_DATA_MODE; } },
}));
jest.mock("../features/auth/Auth", () => ({
  Welcome: () => <MockText>Mock welcome</MockText>,
  Login: () => <MockText>Mock sign-in</MockText>,
  PhoneVerification: () => <MockText>Mock application</MockText>,
}));
jest.mock("./Entry", () => ({
  WelcomeScreen: () => <MockText>Remote welcome</MockText>,
  SellerLoginScreen: () => <MockText>Remote sign-in</MockText>,
}));

afterEach(() => { process.env.EXPO_PUBLIC_DATA_MODE = "MOCK"; });

it("opens backend authentication and application routes in remote mode", async () => {
  process.env.EXPO_PUBLIC_DATA_MODE = "REMOTE";
  await render(<><Index /><SignIn /><Apply /></>);
  expect(screen.getAllByText("Remote sign-in")).toHaveLength(3);
});

it("retains demo entry routes when explicitly selected", async () => {
  await render(<><Index /><SignIn /><Apply /></>);
  expect(screen.getByText("Mock welcome")).toBeTruthy();
  expect(screen.getByText("Mock sign-in")).toBeTruthy();
  expect(screen.getByText("Mock application")).toBeTruthy();
});
