import { describe, expect, it, jest } from "@jest/globals";
import { api } from "../auth";
import { appVersionResponse, checkAppVersion, recordUpdatePrompt, safeUpdateUrl } from "./appVersion";

jest.mock("../auth", () => ({ api: { post: jest.fn() } }));

describe("app version contract", () => {
  it("sends only verified public release context and validates the direct response", async () => {
    const result = appVersionResponse.parse({
      updateAvailable: true,
      updateRequired: false,
      installedVersion: "1.0.0",
      latestVersion: "1.1.0",
      minimumSupportedVersion: "1.0.0",
      downloadUrl: "https://play.google.com/store/apps/details?id=com.partlane.seller",
      releaseNotes: [{ locale: "en-IN", title: "Update", content: "Reliability fixes." }],
      updateMessage: null,
      forceUpdate: false,
      rolloutEligible: true,
    });
    jest.mocked(api.post).mockResolvedValueOnce(result);
    await expect(checkAppVersion({ platform: "ANDROID", installedVersion: "1.0.0", buildNumber: "12" }))
      .resolves.toEqual(result);
    expect(api.post).toHaveBeenCalledWith("/app-versions/check", {
      application: "SELLER_APP",
      platform: "ANDROID",
      channel: "PRODUCTION",
      installedVersion: "1.0.0",
      buildNumber: "12",
    });
    expect(api.post).not.toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
      installationId: expect.anything(),
      sellerId: expect.anything(),
      userId: expect.anything(),
    }));
  });

  it("rejects malformed or unsafe update URLs before opening them", () => {
    expect(safeUpdateUrl("https://play.google.com/store/apps")).toBe("https://play.google.com/store/apps");
    expect(safeUpdateUrl("javascript:alert(1)")).toBeUndefined();
    expect(safeUpdateUrl("http://updates.example.com/app.apk")).toBeUndefined();
    expect(safeUpdateUrl("https://user:pass@updates.example.com/app.apk")).toBeUndefined();
    expect(safeUpdateUrl("https://localhost/app.apk")).toBeUndefined();
    expect(safeUpdateUrl("https://127.0.0.1/app.apk")).toBeUndefined();
  });

  it("records only the supported prompt event without claiming an update occurred", async () => {
    jest.mocked(api.post).mockResolvedValueOnce({});
    await recordUpdatePrompt({ platform: "IOS", installedVersion: "1.0.0", latestVersion: null });
    expect(api.post).toHaveBeenLastCalledWith("/app-versions/events", {
      application: "SELLER_APP", platform: "IOS", channel: "PRODUCTION", installedVersion: "1.0.0", action: "PROMPTED",
    });
  });
});
