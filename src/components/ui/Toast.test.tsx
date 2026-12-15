import { afterEach, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Toast } from "./Toast";

afterEach(() => jest.useRealTimers());

it("dismisses a success notification on request", async () => {
  const dismiss = jest.fn();
  await render(<Toast message="Business details saved." onDismiss={dismiss} />);
  expect(screen.getByText("Business details saved.")).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "Dismiss notification" }));
  expect(dismiss).toHaveBeenCalledTimes(1);
});

it("dismisses a success notification after six seconds", async () => {
  jest.useFakeTimers();
  const dismiss = jest.fn();
  await render(<Toast message="Business details saved." onDismiss={dismiss} />);
  await act(() => { jest.advanceTimersByTime(6000); });
  expect(dismiss).toHaveBeenCalledTimes(1);
});
