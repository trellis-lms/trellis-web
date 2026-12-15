import { describe, expect, it } from "vitest";
import { isAllowedWrite } from "../session.origin";

const APP = "https://app.example.test";
const write = (overrides: Partial<Parameters<typeof isAllowedWrite>[0]>) =>
  isAllowedWrite({ method: "POST", origin: null, fetchSite: null, appOrigin: APP, ...overrides });

describe("same-origin check for writes", () => {
  it("lets safe methods through without any header", () => {
    expect(write({ method: "GET" })).toBe(true);
  });

  it("accepts a write whose Origin is the app", () => {
    expect(write({ origin: APP })).toBe(true);
  });

  it("refuses a write from another origin, even if Sec-Fetch-Site claims same-origin", () => {
    expect(write({ origin: "https://evil.example.test" })).toBe(false);
    expect(write({ origin: "https://evil.example.test", fetchSite: "same-origin" })).toBe(false);
  });

  it("refuses the same host on another scheme", () => {
    expect(write({ origin: "http://app.example.test" })).toBe(false);
  });

  it("falls back to Sec-Fetch-Site when there is no Origin", () => {
    expect(write({ fetchSite: "same-origin" })).toBe(true);
    expect(write({ fetchSite: "cross-site" })).toBe(false);
    expect(write({ fetchSite: "same-site" })).toBe(false);
  });

  it("refuses a write that carries neither header", () => {
    expect(write({})).toBe(false);
  });
});
