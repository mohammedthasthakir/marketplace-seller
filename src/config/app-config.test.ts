import { describe, expect, it } from "@jest/globals";
import { resolveDataMode } from "./app-config";

describe("data mode", () => {
  it("uses remote mode by default and enables demo only explicitly", () => {
    expect(resolveDataMode(undefined)).toBe("REMOTE");
    expect(resolveDataMode("REMOTE")).toBe("REMOTE");
    expect(resolveDataMode("MOCK")).toBe("MOCK");
  });

  it("rejects unrecognized modes rather than falling back to demo data", () => {
    expect(() => resolveDataMode("mock")).toThrow("EXPO_PUBLIC_DATA_MODE");
  });
});
