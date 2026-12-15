import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { api } from "../auth";
import { fetchSellerConfiguration, sellerConfigurationSchema } from "./sellerConfiguration";
import type { ConfigurationContext } from "./effective";

jest.mock("../auth", () => ({
  api: { getSellerConditional: jest.fn() },
  useAccess: jest.fn(),
}));

const context: ConfigurationContext = {
  application: "SELLER_APP", platform: "WEB", channel: "STAGING", locale: "en-IN",
};
const branch = "10000000-0000-4000-8000-000000000001";
const configuration = {
  version: "v1", ...context, settings: {}, features: {}, ui: {}, uiMetadata: {},
  campaigns: [], experiments: [], branchId: null, limits: { "seller.staff.max_count": 25 },
};

beforeEach(() => jest.mocked(api.getSellerConditional).mockReset());

describe("seller effective configuration", () => {
  it("uses the seller session, omits client identity and preserves only returned limits on 304", async () => {
    jest.mocked(api.getSellerConditional)
      .mockResolvedValueOnce({ status: 200, data: configuration, etag: '"v1"' })
      .mockResolvedValueOnce({ status: 304, data: undefined, etag: undefined });
    const first = await fetchSellerConfiguration(context);
    expect(first.configuration.limits).toEqual({ "seller.staff.max_count": 25 });
    expect(first.configuration.limits["seller.branch.max_count"]).toBeUndefined();
    expect(api.getSellerConditional).toHaveBeenCalledWith("/seller/configuration/effective", {
      platform: "WEB", channel: "STAGING", locale: "en-IN", environment: undefined, branchId: undefined,
    }, undefined, undefined);
    await expect(fetchSellerConfiguration(context, undefined, first)).resolves.toEqual(first);
    expect(api.getSellerConditional).toHaveBeenLastCalledWith(
      "/seller/configuration/effective", expect.any(Object), '"v1"', undefined,
    );
  });

  it("does not reuse another branch's response or ETag", async () => {
    jest.mocked(api.getSellerConditional).mockResolvedValueOnce({
      status: 200, data: { ...configuration, branchId: branch }, etag: '"branch"',
    });
    const branchSnapshot = await fetchSellerConfiguration(context, branch);
    await expect(fetchSellerConfiguration(context, undefined, branchSnapshot)).rejects.toThrow("cache context");
    await expect(fetchSellerConfiguration({ ...context, environment: "other" }, branch, branchSnapshot)).rejects.toThrow("cache context");
    expect(api.getSellerConditional).toHaveBeenCalledTimes(1);
    expect(api.getSellerConditional).toHaveBeenCalledWith(
      "/seller/configuration/effective", expect.objectContaining({ branchId: branch }), undefined, undefined,
    );
  });

  it("rejects orphaned 304, mismatched branch, malformed limits and propagates offline failures", async () => {
    jest.mocked(api.getSellerConditional).mockResolvedValueOnce({ status: 304, data: undefined, etag: undefined });
    await expect(fetchSellerConfiguration(context)).rejects.toThrow("without a cached response");
    jest.mocked(api.getSellerConditional).mockResolvedValueOnce({
      status: 200, data: { ...configuration, branchId: branch }, etag: undefined,
    });
    await expect(fetchSellerConfiguration(context)).rejects.toThrow("requested contract");
    expect(sellerConfigurationSchema.safeParse({ ...configuration, limits: { "seller.staff.max_count": -1 } }).success).toBe(false);
    jest.mocked(api.getSellerConditional).mockRejectedValueOnce(new Error("offline"));
    await expect(fetchSellerConfiguration(context)).rejects.toThrow("offline");
  });
});
