import { expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { OnboardingStepper } from "./OnboardingStepper";

const steps = [
  { path: "/business", title: "Business details" },
  { path: "/kyc", title: "Identity and KYC" },
  { path: "/status", title: "Application status" },
] as const;

it("identifies the current section without claiming previous sections are complete", async () => {
  await render(<OnboardingStepper steps={steps} current={2} />);
  expect(screen.getByText("3 / 3")).toBeTruthy();
  expect(screen.getByLabelText("Application status, current section")).toBeTruthy();
  expect(screen.getByText("Section order does not indicate completion.")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Go to Business details" })).toBeNull();
});

it("navigates to another section when navigation is enabled", async () => {
  const navigate = jest.fn();
  await render(<OnboardingStepper steps={steps} current={1} onNavigate={navigate} />);
  expect(screen.getByLabelText("Identity and KYC, current section")).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "Go to Application status" }));
  expect(navigate).toHaveBeenCalledWith("/status");
});

it("indicates when sections extend beyond the available width", async () => {
  await render(<OnboardingStepper steps={steps} current={0} />);
  await fireEvent(screen.getByLabelText("Application sections"), "layout", { nativeEvent: { layout: { width: 200 } } });
  expect(screen.getByText("Scroll to see all sections.")).toBeTruthy();
});
