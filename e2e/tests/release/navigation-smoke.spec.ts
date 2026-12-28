import type { Page } from "@playwright/test";
import { PERMISSIONS, type Permission } from "../../../src/entities/auth/auth.constants";
import type { AuthUser } from "../../../src/entities/auth/auth.types";
import { closedAreasOf, type FeatureFlags } from "../../../src/shared/lib/featureFlags";
import {
  enterableAreas,
  visibleGroups,
  type NavContext,
} from "../../../src/shared/navigation/appAreas.utils";
import { ADMINISTRATOR } from "../../data/navigation";
import { LEARNERS, TEACHER, type Account } from "../../data/release";
import { REAL_BACKEND } from "../../data/real-backend";
import { expect, test } from "../../fixtures/base-test";
import { api, signInByScreen } from "../../utils/release";

/**
 * Every way in that a signed-in person is offered leads to a working screen. The list comes from the nav
 * registry for their permissions and the server's switches, plus every link their home and the public home
 * show (header, menu, shortcuts, footer), so a new entry is covered without a change here.
 *
 * Run it against a production build made without mocks, with the same NEXT_PUBLIC_FEATURE_* values in this
 * process, since the registry reads them. A switched-off area is not offered and so not opened: the run
 * notes which ones were off.
 */
const ROLES = [
  { role: "learner", account: LEARNERS[0], home: "/en/learn" },
  { role: "teacher", account: TEACHER, home: "/en/studio/home" },
  { role: "administrator", account: ADMINISTRATOR, home: "/en/admin" },
] as const;

/** What a screen says when the way in led nowhere. A line saying one item is switched off is not that. */
const DEAD_END =
  /this feature is turned off|not (yet )?available|do not have access|page not found|something went wrong|(could|can) ?not be (loaded|shown)/i;
const RAW_CODE = /\b[A-Z]{3,}_[A-Z_]{3,}\b|\bMISSING_MESSAGE\b|\[object Object\]/;
const SETTLE_MS = 1_500;
const SHOWN_MS = 15_000;

const linksOf = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLAnchorElement>("a[href]")]
      .filter((a) => a.origin === location.origin && !a.pathname.startsWith("/api/"))
      .map((a) => a.pathname.replace(/^\/(vi|en|zh)(?=\/|$)/, "") || "/"),
  );

async function settle(page: Page, path: string) {
  await page.goto(path);
  // Not every screen has a heading; every one draws a main region.
  await page.locator("main").last().waitFor({ timeout: SHOWN_MS });
  // The notification stream stays open, so the network never goes idle.
  await page.waitForTimeout(SETTLE_MS);
}

test.skip(!REAL_BACKEND, "Needs a real backend.");

for (const { role, account, home } of ROLES) {
  test(`every entry offered to the ${role} leads to a working screen`, async ({ page }, testInfo) => {
    test.skip(!(account as Account | undefined)?.password, `No ${role} account in the environment.`);
    test.setTimeout(10 * 60_000);
    const errors: string[] = [];
    let current = "sign-in";
    await signInByScreen(page, account as Account);
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(`${current}: ${message.text()} ${message.location().url}`);
    });
    page.on("pageerror", (error) => errors.push(`${current}: ${error.message}`));

    const user = await api<AuthUser>(page, "GET", "/api/auth/me");
    const config = await api<{ featureFlags: FeatureFlags }>(page, "GET", "/api/app-config");
    const context: NavContext = {
      can: (permission: Permission) => user.permissions.includes(permission),
      isFixtureMode: false,
      closed: closedAreasOf(config.featureFlags),
    };
    testInfo.annotations.push({ type: "switched off", description: [...(context.closed ?? [])].join(", ") });
    if (role !== "learner") expect(context.can(PERMISSIONS.TEACH), "an account that may teach").toBe(true);

    const entries = enterableAreas(context).flatMap((area) =>
      visibleGroups(area, context).flatMap((group) => group.items.map((item) => item.href)),
    );
    const offered = new Set(entries);
    for (const start of [home, "/en"]) {
      current = start;
      await settle(page, start);
      for (const link of await linksOf(page)) offered.add(link);
    }
    // Signed in already: the sign-in pages only send the visitor on.
    const targets = [...offered].filter((path) => !/^\/(login|register)/.test(path)).sort();
    testInfo.annotations.push({ type: "opened", description: targets.join(" ") });

    for (const target of targets) {
      current = target;
      await test.step(target, async () => {
        const failed = await settle(page, `/en${target === "/" ? "" : target}`).then(
          () => undefined,
          (error: Error) => error.message,
        );
        expect.soft(failed, `${target}: no screen`).toBeUndefined();
        const text = await page.locator("body").innerText();
        expect.soft(text.match(DEAD_END)?.[0], `${target}: dead end`).toBeUndefined();
        expect.soft(text.match(RAW_CODE)?.[0], `${target}: raw code`).toBeUndefined();
      });
    }
    expect(errors, "console errors").toEqual([]);
  });
}
