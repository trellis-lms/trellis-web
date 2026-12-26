import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PERMISSIONS, type Permission } from "@/entities/auth/auth.constants";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { ACCOUNT_NAV_ITEM, APP_AREAS } from "../appAreas";
import { AREA_IDS } from "../appAreas.constants";
import { areaOfPath, enterableAreas, landingFor, visibleGroups, type NavContext } from "../appAreas.utils";

const APP_ROOT = join(process.cwd(), "src", "app", "[locale]");
const PROTECTED_ROOT = join(APP_ROOT, "(protected)");
const isGroup = (name: string) => name.startsWith("(") && name.endsWith(")");
const isRouteFolder = (name: string) => !name.startsWith("_") && !name.startsWith("@");

/** URL patterns of every `page.tsx` under `dir`, with route groups removed: `/studio/cohorts/[cohortId]`. */
function pagePatterns(dir: string, prefix = ""): string[] {
  const entries = readdirSync(dir, { withFileTypes: true });
  const own = entries.some((entry) => entry.isFile() && entry.name === "page.tsx") ? [prefix || "/"] : [];
  const nested = entries
    .filter((entry) => entry.isDirectory() && isRouteFolder(entry.name))
    .flatMap((entry) =>
      pagePatterns(join(dir, entry.name), isGroup(entry.name) ? prefix : `${prefix}/${entry.name}`),
    );
  return [...own, ...nested];
}

const matches = (pattern: string, href: string) => {
  const parts = pattern.split("/");
  const target = href.split("?", 1)[0]?.split("/") ?? [];
  return (
    parts.length === target.length &&
    parts.every((part, index) => part.startsWith("[") || part === target[index])
  );
};

const ALL_PAGES = pagePatterns(APP_ROOT);
const PROTECTED_PAGES = pagePatterns(PROTECTED_ROOT);
const allItems = APP_AREAS.flatMap((area) => area.groups.flatMap((group) => group.items));

describe("the area registry", () => {
  it("covers every protected page, so no screen is missing from the gates and the proxy", () => {
    const uncovered = PROTECTED_PAGES.filter((pattern) => !areaOfPath(pattern.replace(/\[[^\]]+\]/g, "x")));

    expect(uncovered).toEqual([]);
  });

  it("points every nav entry at a page that exists", () => {
    const missing = [...allItems, ACCOUNT_NAV_ITEM]
      .map((item) => item.href)
      .filter((href) => !ALL_PAGES.some((pattern) => matches(pattern, href)));

    expect(missing).toEqual([]);
  });

  it("lists the admin area only for a user who holds an admin permission", () => {
    const reader: NavContext = { can: () => false, isFixtureMode: false };
    const admin: NavContext = {
      can: (permission: Permission) => permission === PERMISSIONS.USER_READ,
      isFixtureMode: false,
    };

    expect(enterableAreas(reader).map((area) => area.id)).not.toContain(AREA_IDS.ADMIN);
    expect(enterableAreas(admin).map((area) => area.id)).toContain(AREA_IDS.ADMIN);
  });

  it("never offers an entry whose route is closed", () => {
    const everything: NavContext = { can: () => true, isFixtureMode: false };
    const learner = APP_AREAS.find((area) => area.id === AREA_IDS.LEARNER);
    const hrefs = (learner ? visibleGroups(learner, everything) : []).flatMap((group) =>
      group.items.map((item) => item.href),
    );

    // A default build releases video only; of `/learn`, only the classes, the practice sets, the notebook, the review and the assigned exams that run on the API show.
    expect(hrefs).toContain(VIDEO_STUDY_ROUTES.library);
    expect(hrefs.filter((href) => href.startsWith(LEARNING_ROUTES.learn)).toSorted()).toEqual(
      [
        LEARNING_ROUTES.assignments,
        LEARNING_ROUTES.mistakes,
        LEARNING_ROUTES.myClasses,
        LEARNING_ROUTES.practice,
        LEARNING_ROUTES.review,
        LEARNING_ROUTES.reviewWords,
      ].toSorted(),
    );
  });

  it("lands a signed-in user on an open entry", () => {
    const landing = landingFor({ can: () => false, isFixtureMode: false });

    expect(areaOfPath(landing)).toBeDefined();
  });
});
