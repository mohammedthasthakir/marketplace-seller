import { beforeEach, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { View as MockView } from "react-native";
import { ApiError } from "../api/client";
import * as auth from "../auth";
import { SellerLoginScreen } from "./Entry";

const mockReplace = jest.fn();
jest.mock("lucide-react-native", () => {
  const Icon = () => null;
  return { AlertCircle: Icon, Check: Icon, ChevronDown: Icon, ChevronRight: Icon, X: Icon };
});
jest.mock("expo-router", () => ({
  router: { replace: (...args: unknown[]) => mockReplace(...args), push: jest.fn() },
  Link: ({ children }: { children: ReactNode }) => children,
}));
jest.mock("../components/ui/EntryLayout", () => ({
  EntryLayout: ({ children, toast }: { children: ReactNode; toast?: ReactNode }) => <MockView>{children}{toast}</MockView>,
}));
jest.mock("../auth", () => ({
  ...jest.requireActual<typeof import("../auth")>("../auth"),
  restoreCustomer: jest.fn(),
  requestSellerOtp: jest.fn(),
  verifySellerOtp: jest.fn(),
  startSellerOtpOutcome: jest.fn(),
  selectSeller: jest.fn(),
}));

const id = "44c511a5-557b-4be1-86af-05a2cbbe43a0";
const common = { accessToken: "test-access", refreshToken: "test-refresh", user: { id, roles: ["CUSTOMER"] } };

beforeEach(() => {
  jest.clearAllMocks();
  auth.useAccess.setState({ customer: false, sellerId: undefined });
  jest.mocked(auth.restoreCustomer).mockResolvedValue(undefined);
  jest.mocked(auth.requestSellerOtp).mockResolvedValue({ challengeId: id, expiresInSeconds: 300 });
});

async function enterCode() {
  await render(<SellerLoginScreen />);
  await waitFor(() => expect(auth.restoreCustomer).toHaveBeenCalled());
  expect(screen.getByRole("button", { name: "Country code: India (+91)" })).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText("Indian mobile number"), "9876543210");
  await fireEvent.press(screen.getByRole("button", { name: "Request SMS code" }));
  await screen.findByLabelText("SMS verification code");
  expect(auth.requestSellerOtp).toHaveBeenCalledWith("9876543210");
  expect(screen.getByText("Enter the code for your mobile number ending in 3210.")).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText("SMS verification code"), "123456");
  await fireEvent.press(screen.getByRole("button", { name: "Verify and continue" }));
}

it("opens the dashboard for an approved seller after OTP verification", async () => {
  const outcome = { ...common, nextStep: "DASHBOARD" as const, user: { id, sellerId: id, appContext: "SELLER" as const, roles: ["SELLER"] } };
  jest.mocked(auth.verifySellerOtp).mockResolvedValue(outcome);
  jest.mocked(auth.startSellerOtpOutcome).mockResolvedValue(outcome);
  await enterCode();
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/dashboard"));
  expect(auth.verifySellerOtp).toHaveBeenCalledWith("9876543210", id, "123456", expect.any(String));
});

it("opens onboarding for a new applicant without requiring another OTP", async () => {
  const outcome = { ...common, nextStep: "ONBOARDING" as const, application: null };
  jest.mocked(auth.verifySellerOtp).mockResolvedValue(outcome);
  jest.mocked(auth.startSellerOtpOutcome).mockResolvedValue(outcome);
  await enterCode();
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/status"));
  expect(auth.verifySellerOtp).toHaveBeenCalledTimes(1);
});

it("asks users with multiple seller accounts to select one before opening the dashboard", async () => {
  const outcome = { ...common, nextStep: "SELECT_SELLER" as const, sellers: [{ id, businessName: "Example seller" }], application: null };
  jest.mocked(auth.verifySellerOtp).mockResolvedValue(outcome);
  jest.mocked(auth.startSellerOtpOutcome).mockResolvedValue(outcome);
  await enterCode();
  await fireEvent.press(await screen.findByRole("button", { name: "Example seller" }));
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/dashboard"));
  expect(auth.selectSeller).toHaveBeenCalledWith(id);
});

it("keeps the user on verification when the OTP is rejected", async () => {
  jest.mocked(auth.verifySellerOtp).mockRejectedValue(new ApiError("Invalid or expired OTP.", 401));
  await enterCode();
  expect(await screen.findByText("That code is invalid or expired. Check it or request another code.")).toBeTruthy();
  expect(screen.getByLabelText("SMS verification code")).toBeTruthy();
  expect(auth.startSellerOtpOutcome).not.toHaveBeenCalled();
  expect(mockReplace).not.toHaveBeenCalled();
});

it("shows a code validation message only after an invalid submission", async () => {
  await render(<SellerLoginScreen />);
  await waitFor(() => expect(auth.restoreCustomer).toHaveBeenCalled());
  await fireEvent.changeText(screen.getByLabelText("Indian mobile number"), "9876543210");
  await fireEvent.press(screen.getByRole("button", { name: "Request SMS code" }));
  await screen.findByLabelText("SMS verification code");
  expect(screen.queryByText("Enter the six-digit code.")).toBeNull();
  await fireEvent.changeText(screen.getByLabelText("SMS verification code"), "123");
  await fireEvent.press(screen.getByRole("button", { name: "Verify and continue" }));
  expect(await screen.findByText("Enter the six-digit code.")).toBeTruthy();
  expect(auth.verifySellerOtp).not.toHaveBeenCalled();
});
