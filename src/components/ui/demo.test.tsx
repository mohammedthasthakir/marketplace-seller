import { expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { z } from "zod";
import { useState } from "react";
import { Button, Confirm, Disclosure, Form, Input, Rows, Select, Toggle, field } from "./demo";

jest.mock("lucide-react-native", () => {
  const Icon = () => null;
  return { AlertCircle: Icon, Check: Icon, ChevronDown: Icon, ChevronRight: Icon, LoaderCircle: Icon, PackageOpen: Icon, X: Icon };
});

jest.mock("expo-router", () => {
  const { Children, isValidElement } = jest.requireActual<typeof import("react")>("react");
  return { Link: ({ children }: { children: ReactNode }) => {
    const child = Children.only(children);
    if (isValidElement<{ style: unknown }>(child)) {
      if (!child.props.style || Array.isArray(child.props.style) || typeof child.props.style !== "object") throw new Error("Link slots require flattened styles");
    }
    return child;
  } };
});

it("keeps layout styles attached to linked buttons and record rows", async () => {
  await render(<><Button primary label="Create product" href="/record/catalogue/new" /><Rows rows={[{ id: "a", title: "Brake pad", status: "ACTIVE" }]} href={() => "/catalogue"} /></>);
  expect(screen.getByRole("link", { name: "Create product" })).toBeTruthy();
  expect(screen.getByText("Brake pad")).toBeTruthy();
});

it("renders an entire server page without adding a second pagination layer", async () => {
  const rows = Array.from({ length: 12 }, (_, index) => ({ id: String(index), title: `Record ${index}` }));
  await render(<Rows rows={rows} paginate={false} />);
  expect(screen.getByText("Record 11")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
});

it("forwards focus and blur events from shared inputs", async () => {
  const focus = jest.fn();
  const blur = jest.fn();
  await render(<Input label="Email" onFocus={focus} onBlur={blur} />);
  await fireEvent(screen.getByLabelText("Email"), "focus", {});
  await fireEvent(screen.getByLabelText("Email"), "blur", {});
  expect(focus).toHaveBeenCalledTimes(1);
  expect(blur).toHaveBeenCalledTimes(1);
});

it("offers only India as a phone country code without changing the input value", async () => {
  const change = jest.fn();
  await render(<Input label="Mobile number" indianPhone value="9876543210" onChangeText={change} />);
  await fireEvent.press(screen.getByRole("button", { name: "Country code: India (+91)" }));
  expect(screen.getAllByRole("radio")).toHaveLength(1);
  await fireEvent.press(screen.getByRole("radio", { name: "India (+91)" }));
  expect(screen.getByLabelText("Mobile number").props.value).toBe("9876543210");
  expect(change).not.toHaveBeenCalled();
});

it("shows the India country code for business phone forms while submitting national digits", async () => {
  const submit = jest.fn();
  await render(<Form fields={[field("businessPhone")]} submit={submit} />);
  expect(screen.getByRole("button", { name: "Country code: India (+91)" })).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText("Business Phone"), "9876543210");
  await fireEvent.press(screen.getByRole("button", { name: "Save changes" }));
  expect(submit).toHaveBeenCalledWith({ businessPhone: "9876543210" });
});

it("supports explicitly identified phone fields with different names", async () => {
  await render(<Form fields={[{ key: "mobile", label: "Mobile", indianPhone: true }]} submit={jest.fn()} />);
  expect(screen.getByRole("button", { name: "Country code: India (+91)" })).toBeTruthy();
  expect(screen.getByLabelText("Mobile").props.inputMode).toBe("tel");
});

it("opens a filter, selects an option, and closes it", async () => {
  const change = jest.fn();
  await render(<SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, right: 0, bottom: 34, left: 0 } }}>
    <Select label="Branch" value="" options={[{ value: "", label: "All branches" }, { value: "chennai", label: "Chennai" }]} change={change} />
  </SafeAreaProvider>);
  await fireEvent.press(screen.getByRole("button", { name: "Branch: All branches" }));
  await fireEvent.press(screen.getByRole("radio", { name: "Chennai" }));
  expect(change).toHaveBeenCalledWith("chennai");
  expect(screen.queryByRole("radio", { name: "Chennai" })).toBeNull();
});

it("shows supplementary details only when expanded", async () => {
  await render(<Disclosure label="Specifications"><Button label="Part information" /></Disclosure>);
  expect(screen.queryByRole("button", { name: "Part information" })).toBeNull();
  await fireEvent.press(screen.getByRole("button", { name: "Specifications" }));
  expect(screen.getByRole("button", { name: "Part information" })).toBeTruthy();
});

it("shows field validation and clears it when the value changes", async () => {
  const schema = z.object({ sku: z.string().min(3, "Enter at least three characters.") });
  await render(<Form fields={[field("sku", "SKU")]} initial={{ sku: "" }} submit={(values) => schema.parse(values)} />);
  await fireEvent.press(screen.getByRole("button", { name: "Save changes" }));
  expect(screen.getByText("Enter at least three characters.")).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText("SKU"), "SKU-001");
  expect(screen.queryByText("Enter at least three characters.")).toBeNull();
});

it("updates accessible switch state and blocks disabled changes", async () => {
  const change = jest.fn();
  function TestToggle() {
    const [value, setValue] = useState(false);
    return <><Toggle label="Stock banner" value={value} change={setValue} /><Toggle label="Disabled toggle" value={false} disabled change={change} /></>;
  }
  await render(<TestToggle />);
  expect(screen.getByRole("switch", { name: "Stock banner", checked: false })).toBeTruthy();
  await fireEvent.press(screen.getByRole("switch", { name: "Stock banner" }));
  expect(screen.getByRole("switch", { name: "Stock banner", checked: true })).toBeTruthy();
  await fireEvent.press(screen.getByRole("switch", { name: "Disabled toggle" }));
  expect(change).not.toHaveBeenCalled();
});

it("discards closed multiselect drafts and commits only on apply", async () => {
  const change = jest.fn();
  await render(<SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, right: 0, bottom: 34, left: 0 } }}>
    <Select label="Branches" value="" options={[{ value: "chennai", label: "Chennai" }]} change={change} multiple />
  </SafeAreaProvider>);
  await fireEvent.press(screen.getByRole("button", { name: "Branches: Choose" }));
  await fireEvent.press(screen.getByRole("checkbox", { name: "Chennai" }));
  expect(screen.getByRole("checkbox", { name: "Chennai", checked: true })).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "Close" }));
  expect(change).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole("button", { name: "Branches: Choose" }));
  await fireEvent.press(screen.getByRole("checkbox", { name: "Chennai", checked: false }));
  await fireEvent.press(screen.getByRole("button", { name: "Apply selection" }));
  expect(change).toHaveBeenCalledWith("chennai");
});

it("keeps confirmation open and reports a failed action", async () => {
  await render(<Confirm label="Delete draft" message="Remove this demo record?" action={async () => { throw new Error("Permission denied."); }} />);
  await fireEvent.press(screen.getByRole("button", { name: "Delete draft" }));
  await fireEvent.press(screen.getByRole("button", { name: "Confirm" }));
  expect(screen.getByText("Permission denied.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Cancel" })).toBeTruthy();
  expect(screen.queryByText("Updated.")).toBeNull();
});
