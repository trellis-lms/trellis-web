import { afterEach, expect, it, vi } from "vitest";
import { authApi } from "../auth.api";
import { AUTH_API } from "../auth.constants";
import { configureAuth, get, type AuthAdapter } from "@/shared/api/http";
import { ApiError } from "@/shared/api/apiError";
import { refreshDueAt } from "@/shared/api/refreshTiming";

const adapter = (overrides: Partial<AuthAdapter> = {}): AuthAdapter => ({
  isSignedIn: () => false,
  accessExpiresAt: () => null,
  refreshDueAt: () => null,
  isRefreshable: () => false,
  endsSession: () => false,
  refresh: async () => {},
  onSessionEnd: () => {},
  ...overrides,
});

afterEach(() => {
  vi.unstubAllGlobals();
  configureAuth(adapter());
});

it("sends the email code and new password to reset without a bearer", async () => {
  const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", fetch);
  const payload = { email: "learner@example.test", code: "mailed-code", newPassword: "new-password" };

  await authApi.resetPassword(payload);

  expect(fetch).toHaveBeenCalledWith(
    expect.stringContaining(AUTH_API.RESET_PASSWORD),
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify(payload),
    }),
  );
  const [, options] = fetch.mock.calls.at(0) ?? [];
  expect(options.headers.Authorization).toBeUndefined();
});

it("shares one refresh between concurrent native unauthorized reads", async () => {
  let refreshed = false;
  const refresh = vi.fn(async () => {
    refreshed = true;
  });
  configureAuth(
    adapter({
      isSignedIn: () => true,
      accessExpiresAt: () => 1,
      isRefreshable: (code) => code === "UNAUTHENTICATED",
      refresh,
    }),
  );
  const fetch = vi.fn(async () =>
    refreshed ? Response.json({ id: "user" }) : Response.json({ code: "UNAUTHENTICATED" }, { status: 401 }),
  );
  vi.stubGlobal("fetch", fetch);

  const results = await Promise.all([get("/api/auth/me"), get("/api/auth/me")]);

  expect(refresh).toHaveBeenCalledTimes(1);
  expect(results).toEqual([{ id: "user" }, { id: "user" }]);
});

it("does not rotate again when another tab already refreshed while this one waited for the lock", async () => {
  let expiry = 1;
  const refresh = vi.fn(async () => {});
  configureAuth(
    adapter({
      isSignedIn: () => true,
      accessExpiresAt: () => expiry,
      isRefreshable: () => true,
      refresh,
    }),
  );
  // The lock is granted only after the other tab has stored its new expiry.
  vi.stubGlobal("navigator", {
    locks: {
      request: async (_name: string, work: () => Promise<void>) => {
        expiry = 2;
        return work();
      },
    },
  });
  let calls = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      calls++ === 0
        ? Response.json({ code: "UNAUTHENTICATED" }, { status: 401 })
        : Response.json({ id: "user" }),
    ),
  );

  await expect(get("/api/auth/me")).resolves.toEqual({ id: "user" });

  expect(refresh).not.toHaveBeenCalled();
});

it("retains the session when refresh fails because the backend is unavailable", async () => {
  const onSessionEnd = vi.fn();
  configureAuth(
    adapter({
      isSignedIn: () => true,
      accessExpiresAt: () => 1,
      isRefreshable: () => true,
      refresh: async () => {
        throw new ApiError("Unavailable", 503);
      },
      onSessionEnd,
    }),
  );
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(Response.json({ code: "UNAUTHENTICATED" }, { status: 401 })),
  );

  await expect(get("/api/auth/me")).rejects.toMatchObject({ status: 503 });

  expect(onSessionEnd).not.toHaveBeenCalled();
});

it.each([401, 403])(
  "ends the session when refresh definitively rejects credentials with %i",
  async (status) => {
    const onSessionEnd = vi.fn();
    configureAuth(
      adapter({
        isSignedIn: () => true,
        accessExpiresAt: () => 1,
        isRefreshable: () => true,
        refresh: async () => {
          throw new ApiError("Rejected", status);
        },
        onSessionEnd,
      }),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json({ code: "UNAUTHENTICATED" }, { status: 401 })),
    );

    await expect(get("/api/auth/me")).rejects.toMatchObject({ status });

    expect(onSessionEnd).toHaveBeenCalledTimes(1);
  },
);

it("never finds a freshly received access token due, however short its life", () => {
  const now = 1_800_000_000_000;

  for (const lifetime of [1_000, 30_000, 60_000, 900_000]) {
    expect(refreshDueAt(now + lifetime, now)).toBeGreaterThan(now);
  }
  expect(refreshDueAt(now + 900_000, now)).toBe(now + 840_000);
  // A browser clock ahead of the server's must not turn every request into a refresh.
  expect(refreshDueAt(now - 5_000, now)).toBeNull();
});
