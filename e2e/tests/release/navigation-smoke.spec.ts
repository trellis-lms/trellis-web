import type { Page } from "@playwright/test";
import { PERMISSIONS, type Permission } from "../../../src/entities/auth/auth.constants";
import type { AuthUser } from "../../../src/entities/auth/auth.types";
import { closedAreasOf, type FeatureFlags } from "../../../src/shared/lib/featureFlags";
import {
  areaById,
  enterableAreas,
  landingFor,
  landingOfArea,
  visibleGroups,
  type NavContext,
} from "../../../src/shared/navigation/appAreas.utils";
import { AREA_IDS } from "../../../src/shared/navigation/appAreas.constants";
import { LEARNING_ROUTES } from "../../../src/shared/constants/routes/learning.routes";
import { STUDIO_ROUTES } from "../../../src/shared/constants/routes/studio.routes";
import { YOUTUBE_HOSTS } from "../../../src/shared/constants/youtube.constants";
import { ADMINISTRATOR } from "../../data/navigation";
import { LEARNERS, TEACHER, type Account } from "../../data/release";
import { REAL_BACKEND } from "../../data/real-backend";
import { expect, test } from "../../fixtures/base-test";
import { api, signInByScreen } from "../../utils/release";

/**
 * Every way in that a signed-in person is offered leads to a working screen. The list comes from the nav
 * registry for their permissions and the server's switches, plus every link their home and the public home
 * show (header, menu, shortcuts, footer), so a new entry is covered without a change here. On top of those,
 * the first item of each list a role works from (a released result, an exam, a class) is opened too, so the
 * accounts need one of each.
 *
 * Run it against a production build made without mocks, with the same NEXT_PUBLIC_FEATURE_* values in this
 * process, since the registry reads them. A switched-off area is not offered and so not opened: the run
 * notes which ones were off.
 */
/** The pages below a list: `under` is the list, the one segment after it names the item. */
type Detail = { list: string; under: string };

const below = (path: string): Detail => ({ list: path, under: path });
const EXAMS_UNDER = STUDIO_ROUTES.studioExam("");

const ROLES: readonly {
  role: string;
  account: Account | undefined;
  area: (typeof AREA_IDS)[keyof typeof AREA_IDS];
  details: readonly Detail[];
}[] = [
  {
    role: "learner",
    account: LEARNERS[0],
    area: AREA_IDS.LEARNER,
    details: [
      below(LEARNING_ROUTES.results),
      below(LEARNING_ROUTES.assignments),
      below(LEARNING_ROUTES.myClasses),
    ],
  },
  {
    role: "teacher",
    account: TEACHER,
    area: AREA_IDS.INSTRUCTOR,
    details: [
      { list: STUDIO_ROUTES.studioAssessments, under: EXAMS_UNDER.replace(/\/$/, "") },
      below(STUDIO_ROUTES.studioCohorts),
      below(STUDIO_ROUTES.studioSessions),
    ],
  },
  { role: "administrator", account: ADMINISTRATOR, area: AREA_IDS.ADMIN, details: [] },
];

/** What a screen says when the way in led nowhere. A line saying one item is switched off is not that. */
const DEAD_END =
  /this feature is turned off|not (yet )?available|do not have (access|permission)|page not found|something went wrong|(could|can) ?not be (loaded|shown)/i;
const RAW_CODE = /\b[A-Z]{3,}_[A-Z_]{3,}\b|\bMISSING_MESSAGE\b|\[object Object\]/;
const SETTLE_MS = 1_500;
const SHOWN_MS = 15_000;
const NOT_FOUND = "status of 404";
/** YouTube has no sharp thumbnail for a video that is not HD; the tile then draws the smaller one. */
const NO_SHARP_THUMBNAIL = new RegExp(`^${YOUTUBE_HOSTS.image}/vi/[\\w-]+/maxresdefault\\.jpg$`);
/** Asking for a video that is not in the learner's library yet: the screen then adds it. */
const NOT_IN_LIBRARY = /\/api\/video-study\/me\/videos\/[^/]+$/;
const isExpected = (text: string, url: string) =>
  text.includes(NOT_FOUND) &&
  (NO_SHARP_THUMBNAIL.test(url) || NOT_IN_LIBRARY.test(url.split("?", 1)[0] ?? ""));

const linksOf = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLAnchorElement>("a[href]")]
      .filter((a) => a.origin === location.origin && !a.pathname.startsWith("/api/"))
      // With the query: it can name a view of its own, with its own reader.
      .map((a) => (a.pathname.replace(/^\/(vi|en|zh)(?=\/|$)/, "") || "/") + a.search),
  );

async function settle(page: Page, path: string) {
  await page.goto(path);
  // Not every screen has a heading; every one draws a main region.
  await page.locator("main").last().waitFor({ timeout: SHOWN_MS });
  // The notification stream stays open, so the network never goes idle.
  await page.waitForTimeout(SETTLE_MS);
}

test.skip(!REAL_BACKEND, "Needs a real backend.");

for (const { role, account, area, details } of ROLES) {
  test(`every entry offered to the ${role} leads to a working screen`, async ({ page }, testInfo) => {
    test.skip(!account?.password, `No ${role} account in the environment.`);
    test.setTimeout(10 * 60_000);
    const errors: string[] = [];
    let current = "sign-in";
    await signInByScreen(page, account as Account);
    page.on("console", (message) => {
      const { url } = message.location();
      if (message.type() === "error" && !isExpected(message.text(), url))
        errors.push(`${current}: ${message.text()} ${url}`);
    });
    // Only the read may miss: a refused write to the same address is a defect.
    page.on("response", (response) => {
      const request = response.request();
      if (
        !response.ok() &&
        request.method() !== "GET" &&
        NOT_IN_LIBRARY.test(new URL(response.url()).pathname)
      )
        errors.push(`${current}: ${request.method()} ${response.url()} -> ${response.status()}`);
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
    // Where the registry sends this user after sign-in, the home of the role's own area and the public home.
    for (const start of new Set([landingFor(context), landingOfArea(areaById(area), context), "/"])) {
      offered.add(start);
      current = start;
      await settle(page, `/en${start === "/" ? "" : start}`);
      for (const link of await linksOf(page)) offered.add(link);
    }
    for (const { list, under } of details) {
      current = list;
      await settle(page, `/en${list}`);
      const item = (await linksOf(page)).find(
        (path) => path.startsWith(`${under}/`) && !path.slice(under.length + 1).includes("/"),
      );
      expect.soft(item, `${list}: nothing to open below it`).toBeDefined();
      if (item) offered.add(item);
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
