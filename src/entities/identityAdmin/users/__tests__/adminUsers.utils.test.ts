import { describe, expect, it } from "vitest";
import { ADMIN_USER_CREATED_WINDOWS, ADMIN_USER_SIGN_IN_WINDOWS } from "../adminUsers.constants";
import { toAdminUserQuery } from "../adminUsers.utils";

const NOW = Date.parse("2026-12-25T00:00:00Z");

describe("toAdminUserQuery", () => {
  it("turns the created window into its first instant and keeps the other filters", () => {
    expect(toAdminUserQuery({ q: "an", created: ADMIN_USER_CREATED_WINDOWS.WEEK }, NOW)).toEqual({
      q: "an",
      createdFrom: "2026-12-18T00:00:00.000Z",
    });
  });

  it("asks for sign-ins before the month for idle accounts", () => {
    expect(toAdminUserQuery({ signedIn: ADMIN_USER_SIGN_IN_WINDOWS.IDLE }, NOW)).toEqual({
      lastSignInTo: "2026-11-25T00:00:00.000Z",
    });
  });

  it("never sends a sign-in range together with neverSignedIn", () => {
    expect(toAdminUserQuery({ signedIn: ADMIN_USER_SIGN_IN_WINDOWS.NEVER }, NOW)).toEqual({
      neverSignedIn: true,
    });
  });
});
