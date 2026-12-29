import { describe, expect, it } from "vitest";
import { releaseProblems } from "../check-release.mjs";

const BACKEND = {
  webUrl: "https://app.example.test/vi/login",
  liveUrl: "wss://api.example.test",
  storageUrl: "https://storage.example.test",
};
const policy = (connect, images) => `default-src 'self'; img-src ${images}; connect-src ${connect}`;

describe("release check", () => {
  it("passes a policy that allows the live connection and the storage", () => {
    const allowed = policy(
      "'self' https://storage.example.test wss://api.example.test",
      "https://*.example.test",
    );

    expect(releaseProblems({ ...BACKEND, policy: allowed })).toEqual([]);
  });

  it("names each directive that would block the browser", () => {
    expect(releaseProblems({ ...BACKEND, policy: policy("'self'", "'self'") })).toHaveLength(3);
  });

  it("refuses an unencrypted live address behind an https page", () => {
    const allowed = policy(
      "https://storage.example.test ws://api.example.test",
      "https://storage.example.test",
    );

    expect(releaseProblems({ ...BACKEND, liveUrl: "ws://api.example.test", policy: allowed })).toHaveLength(
      1,
    );
  });
});
