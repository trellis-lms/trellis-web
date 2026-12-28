import { defineConfig, devices } from "@playwright/test";
import { BACKEND_ORIGIN, REAL_BACKEND } from "./e2e/data/real-backend";

/** Port for the e2e dev server; distinct from the default 3000 so it can run beside `npm run dev`. */
const E2E_PORT = Number(process.env.E2E_PORT ?? 3100);
const BASE_URL = process.env.E2E_BASE_URL ?? `http://localhost:${E2E_PORT}`;

export default defineConfig({
  testDir: "./e2e/tests",
  // TRELLIS_E2E_REAL_BACKEND=1 runs only the specs that need a real backend (native session, user directory):
  // `TRELLIS_BACKEND_URL` names it and the dev server starts with the mock backend off. Without it,
  // everything runs on the in-browser mock backend and those specs skip.
  testMatch: REAL_BACKEND
    ? ["**/auth/native-lifecycle.spec.ts", "**/admin/user-directory.spec.ts", "**/release/*.spec.ts"]
    : "**/*.spec.ts",
  fullyParallel: !REAL_BACKEND,
  workers: REAL_BACKEND ? 1 : undefined,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    // The release path's main loop once more on a phone-sized screen.
    ...(REAL_BACKEND
      ? [
          {
            name: "phone-375",
            testMatch: "**/release/*.spec.ts",
            grep: /@phone/,
            use: { ...devices["Desktop Chrome"], viewport: { width: 375, height: 812 }, hasTouch: true },
          },
        ]
      : []),
  ],
  // Against the dev server with the in-browser mock backend, unless E2E_BASE_URL points elsewhere.
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `npm run dev -- --port ${E2E_PORT}`,
        url: `${BASE_URL}/vi`,
        reuseExistingServer: !process.env.CI,
        env: REAL_BACKEND
          ? { NEXT_PUBLIC_MOCK_DOMAINS: "false", TRELLIS_BACKEND_URL: BACKEND_ORIGIN }
          : {
              NEXT_PUBLIC_MOCK_DOMAINS: "true",
              // The protected-route specs visit areas that are release-gated off by default.
              NEXT_PUBLIC_FEATURE_LEARNING: "true",
              NEXT_PUBLIC_FEATURE_STUDIO: "true",
            },
        timeout: 120_000,
      },
});
