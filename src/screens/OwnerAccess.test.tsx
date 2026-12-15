import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import { OwnerAccess } from "./OwnerAccess";

jest.mock("../config/app-config", () => ({ APP_CONFIG: { dataMode: "REMOTE" } }));
jest.mock("expo-router", () => ({ router: { replace: jest.fn() } }));
jest.mock("../features/auth/Auth", () => ({ AccountChallenge: () => null }));
jest.mock("./Entry", () => {
  const React = require("react");
  const { Pressable, Text } = require("react-native");
  return {
    Action: ({ label, onPress }: { label: string; onPress: () => void }) =>
      <Pressable accessibilityRole="button" onPress={onPress}><Text>{label}</Text></Pressable>,
    Notice: ({ text }: { text: string }) => <Text>{text}</Text>,
    Shell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  };
});

describe("retired seller access routes", () => {
  it.each([
    ["activation", "Approved sellers do not need a separate activation step. Sign in with SMS OTP."],
    ["password/reset", "Password reset is not available for seller sign-in. Sign in with SMS OTP."],
  ] as const)("does not call legacy APIs for %s", async (flow, notice) => {
    await render(<OwnerAccess flow={flow} />);
    expect(screen.getByText(notice)).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Continue to seller sign-in" }));
    expect(router.replace).toHaveBeenCalledWith("/sign-in");
  });
});
