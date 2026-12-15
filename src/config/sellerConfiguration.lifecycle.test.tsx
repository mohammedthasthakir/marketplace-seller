import { afterEach, expect, it, jest } from "@jest/globals";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Button, Text } from "react-native";
import { api, useAccess } from "../auth";
import { useSellerConfiguration } from "./sellerConfiguration";

const branchA = "10000000-0000-4000-8000-000000000001";
const branchB = "10000000-0000-4000-8000-000000000002";
const response = (branchId: string, value: number) => ({
  status: 200, etag: `"${value}"`, data: { version: "v1", application: "SELLER_APP", platform: "WEB",
    channel: "PRODUCTION", locale: "en-IN", settings: {}, features: {}, ui: {}, uiMetadata: {},
    campaigns: [], experiments: [], branchId, limits: { "seller.staff.max_count": value } },
});

afterEach(() => {
  jest.restoreAllMocks();
  useAccess.setState({ sellerId: undefined, sessionEpoch: 0 });
});

it("isolates branch and session responses and hides private limits after a refresh failure", async () => {
  const request = jest.spyOn(api, "getSellerConditional")
    .mockResolvedValueOnce(response(branchA, 10))
    .mockResolvedValueOnce(response(branchB, 20))
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce(response(branchB, 30));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  useAccess.setState({ sellerId: "seller", sessionEpoch: 1 });
  function Probe({ branch }: { branch: string }) {
    const result = useSellerConfiguration("WEB", branch);
    return <><Text>{result.configuration?.limits["seller.staff.max_count"] ?? "unavailable"}</Text>
      {result.error ? <Text>{result.error}</Text> : null}
      <Button title="Refresh limits" onPress={() => void result.refresh()} /></>;
  }
  const view = await render(<QueryClientProvider client={client}><Probe branch={branchA} /></QueryClientProvider>);
  await waitFor(() => expect(screen.getByText("10")).toBeTruthy());
  await view.rerender(<QueryClientProvider client={client}><Probe branch={branchB} /></QueryClientProvider>);
  await waitFor(() => expect(screen.getByText("20")).toBeTruthy());
  expect(screen.queryByText("10")).toBeNull();
  await fireEvent.press(screen.getByRole("button", { name: "Refresh limits" }));
  await waitFor(() => expect(screen.getByText("offline")).toBeTruthy());
  expect(screen.queryByText("20")).toBeNull();
  await act(() => { useAccess.setState({ sellerId: "seller", sessionEpoch: 2 }); });
  await waitFor(() => expect(screen.getByText("30")).toBeTruthy());
  expect(request).toHaveBeenLastCalledWith("/seller/configuration/effective", expect.objectContaining({ branchId: branchB }), undefined, expect.any(AbortSignal));
  client.clear();
});
