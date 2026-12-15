import { afterEach, expect, it, jest } from "@jest/globals";
import { render, screen, waitFor } from "@testing-library/react-native";
import { AccessibilityInfo, Animated, Text } from "react-native";
import { AnimatedEntrance } from "./AnimatedEntrance";

afterEach(() => jest.restoreAllMocks());

it("keeps content visible without animating when reduced motion is enabled", async () => {
  const preference = jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
  const timing = jest.spyOn(Animated, "timing");
  await render(<AnimatedEntrance><Text>Application details</Text></AnimatedEntrance>);
  await waitFor(() => expect(preference).toHaveBeenCalled());
  expect(screen.getByText("Application details")).toBeTruthy();
  expect(timing).not.toHaveBeenCalled();
});
