import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { INBOX_BACKEND_KINDS } from "@/entities/inbox/inbox.constants";
import type { InboxItemDto } from "@/entities/inbox/inbox.types";
import { toInboxEntry } from "@/entities/inbox/inbox.utils";
import { SESSION_PANELS } from "@/entities/instructor/sessions/assessmentSession.constants";
import { ADMIN_ROUTES } from "@/shared/constants/routes/admin.routes";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { EXAM_LINK_ROUTES } from "@/shared/constants/routes/examLink.routes";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { NOTIFICATION_ROUTES } from "@/shared/constants/routes/notification.routes";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { isReleaseRouteAvailable } from "@/shared/lib/releaseFeatures";
import { ACCOUNT_NAV_ITEM, APP_AREAS } from "../appAreas";
import { NAV_MODES } from "../appAreas.constants";
import { APP_ROOT, appPages, matchesPattern } from "./appPages";

/*
 * What a build with the default release switches and no mocks lets people reach. A new page is either
 * open or written down here with the reason it is closed, and nothing may point at a closed one.
 *
 * It cannot see whether an open screen really reads the API (a sample screen added below an open prefix
 * passes), links built by joining strings, links a server sends as text, which branch of a file renders
 * a link (a file listed below is trusted whole), or screens a server switch turns off.
 */
vi.hoisted(() => {
  for (const name of Object.keys(process.env)) {
    if (name.startsWith("NEXT_PUBLIC_FEATURE_") || name === "NEXT_PUBLIC_MOCK_DOMAINS")
      vi.stubEnv(name, undefined);
  }
});

const SAMPLE_DATA = "sample data only";
const NOT_RELEASED = "released later by decision";

/** Page patterns that answer 404 on a release build, on purpose. */
const CLOSED_PAGES: Readonly<Record<string, string>> = {
  "/educators": "marketing page for the teaching area, follows the studio switch",
  "/forgot-password": NOT_RELEASED,
  "/reset-password": NOT_RELEASED,
  "/learn/messages": NOT_RELEASED,
  "/studio/messages": NOT_RELEASED,
  "/studio/activity": SAMPLE_DATA,
  "/studio/assessment-reviews": SAMPLE_DATA,
  "/studio/assessment-reviews/[attemptId]": SAMPLE_DATA,
  "/studio/assessment-sessions/[sessionId]/insights": SAMPLE_DATA,
  "/studio/assessment-sessions/[sessionId]/papers/[attemptId]": SAMPLE_DATA,
  "/studio/grading/[submissionId]": SAMPLE_DATA,
  "/studio/learners": SAMPLE_DATA,
  "/studio/learners/[learnerId]": SAMPLE_DATA,
  "/studio/question-bank/import": SAMPLE_DATA,
};
/** The whole mock admin area. */
const CLOSED_AREA = ADMIN_PREVIEW_ROUTES.root;

/**
 * Sources that name a closed destination and may: a sample screen, never drawn on a release build, or a
 * locale-aware link, which draws nothing when its destination is closed.
 */
const SAMPLE_SCREEN = "sample screen, the server has its own";
const HIDDEN_LINK = "the link draws nothing while closed";
const MAY_NAME_CLOSED: Readonly<Record<string, string>> = {
  "entities/instructor/inbox/inbox.selectors.ts": SAMPLE_SCREEN,
  "entities/messaging/messaging.selectors.ts": SAMPLE_SCREEN,
  "features/admin/home/AdminHomeDashboard.tsx": "lists only the areas that are released",
  "features/admin/shared/access/GrantTable.tsx": SAMPLE_SCREEN,
  "features/auth/forms/ForgotPasswordForm.tsx": "its own page is closed",
  "features/auth/forms/LinkAccountForm.tsx": HIDDEN_LINK,
  "features/auth/forms/LoginForm.tsx": HIDDEN_LINK,
  "features/learning/learner/classes/StudentClassDetail.tsx": SAMPLE_SCREEN,
  "features/learning/shared/content/ContentImportWorkspace.tsx": SAMPLE_SCREEN,
  "features/learning/shared/content/QuestionBankWorkspace.tsx": SAMPLE_SCREEN,
  "features/learning/studio/gradebook/GradebookTable.tsx": "named only for sample rounds",
  "features/learning/studio/grading/AssessmentAttemptReview.tsx": SAMPLE_SCREEN,
  "features/learning/studio/groups/classes/ClassDetailView.tsx": SAMPLE_SCREEN,
  "features/learning/studio/learners/InstructorLearnerDetail.tsx": SAMPLE_SCREEN,
  "features/learning/studio/learners/InstructorLearnersPage.tsx": SAMPLE_SCREEN,
  "features/learning/studio/participants/SessionParticipants.tsx": SAMPLE_SCREEN,
  "features/learning/studio/results/SessionResults.tsx": SAMPLE_SCREEN,
  "features/learning/studio/results/StudentPaperPage.tsx": SAMPLE_SCREEN,
  "features/learning/studio/sessions/hub/ResultsRoster.tsx": SAMPLE_SCREEN,
  "features/learning/studio/videoLessons/detail/AssignmentRoster.tsx": SAMPLE_SCREEN,
  "features/maintenance/guards/MaintenanceGate.tsx": "reads the address, links nowhere",
};

const PAGES = appPages(APP_ROOT);
// A page that refuses to draw without the mocks is closed, whatever its route says.
const REFUSES_WITHOUT_MOCKS =
  /if \(!(?:is\w+Mocked\(\)|mockedDomains\(\)\.has\(MOCK_DOMAIN\.\w+\))\)\s*notFound\(\)/;

const sampleHref = (pattern: string) => pattern.replace(/\[[^\]]+\]/g, "x");

function isPageOpen(pattern: string): boolean {
  const page = PAGES.find((candidate) => candidate.pattern === pattern);
  return !!page && isReleaseRouteAvailable(sampleHref(pattern)) && !REFUSES_WITHOUT_MOCKS.test(page.source);
}

/** The page a link lands on: a literal folder beats a parameter. */
function pageOf(href: string): string | undefined {
  return PAGES.map((page) => page.pattern)
    .filter((pattern) => matchesPattern(pattern, href))
    .sort((left, right) => left.split("[").length - right.split("[").length)[0];
}

const isOpen = (href: string) => {
  const pattern = pageOf(href);
  return pattern !== undefined && isPageOpen(pattern);
};

const isDeclaredClosed = (pattern: string) =>
  pattern in CLOSED_PAGES || pattern === CLOSED_AREA || pattern.startsWith(`${CLOSED_AREA}/`);

const ROUTE_SETS = {
  ADMIN_ROUTES,
  ADMIN_PREVIEW_ROUTES,
  AUTH_ROUTES,
  EXAM_LINK_ROUTES,
  LEARNING_ROUTES,
  NOTIFICATION_ROUTES,
  SITE_ROUTES,
  STUDIO_ROUTES,
  VIDEO_STUDY_ROUTES,
};
/** Builders that are only the start of other addresses. */
const PREFIXES: ReadonlySet<string> = new Set([
  "EXAM_LINK_ROUTES.root",
  "LEARNING_ROUTES.liveChallenges",
  "LEARNING_ROUTES.videoAssignments",
  "LEARNING_ROUTES.catalogCourse",
  "STUDIO_ROUTES.studioLiveChallenges",
  "ADMIN_PREVIEW_ROUTES.operations",
  "ADMIN_PREVIEW_ROUTES.ai",
]);

type Builder = (...args: readonly unknown[]) => string;

/** Every address the route builders produce, keyed `SET.name`. */
const DESTINATIONS = Object.entries(ROUTE_SETS).flatMap(([set, routes]) =>
  Object.entries(routes as Record<string, string | Builder>)
    .map(([name, route]) => {
      const key = `${set}.${name}`;
      if (typeof route === "string") return { key, href: route };
      return { key, href: route(name === "studioExamFromQuestions" ? ["x"] : "x") };
    })
    .filter(({ key }) => !PREFIXES.has(key)),
);
const CLOSED_BUILDERS = new Set(DESTINATIONS.filter(({ href }) => !isOpen(href)).map(({ key }) => key));

const SOURCE_ROOT = join(process.cwd(), "src");
const ROUTE_ALIASES: Readonly<Record<string, string>> = { P: "ADMIN_PREVIEW_ROUTES" };
const NAMED_ROUTE = /\b([A-Z_]+_ROUTES|P)\.(\w+)/g;
const WRITTEN_HREF = /(?:href[=:]\s*\{?|(?:push|replace)\()\s*["'`](\/[^"'`$]*)["'`]/g;
/** The declarations themselves; the registry's entries are checked one by one below. */
const DECLARATIONS = /(__tests__|shared\/constants\/routes|shared\/navigation\/appAreas|^mocks\/)/;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

/** Source files that name a closed destination, with what they name. The mock admin area is exempt. */
function filesNamingClosed(): Map<string, string[]> {
  const found = new Map<string, string[]>();
  for (const path of sourceFiles(SOURCE_ROOT)) {
    const file = relative(SOURCE_ROOT, path).split(sep).join("/");
    if (
      DECLARATIONS.test(file) ||
      /^features\/admin\/(?:access|ai|compliance|content|operations|overview|settings)\//.test(file)
    )
      continue;
    const source = readFileSync(path, "utf8");
    const named = [...source.matchAll(NAMED_ROUTE)]
      .map(([, set, name]) => `${ROUTE_ALIASES[set ?? ""] ?? set}.${name}`)
      .filter((key) => CLOSED_BUILDERS.has(key));
    const written = [...source.matchAll(WRITTEN_HREF)]
      .map(([, href]) => href ?? "")
      .filter((href) => pageOf(href) !== undefined && !isOpen(href));
    if (named.length + written.length > 0) found.set(file, [...new Set([...named, ...written])]);
  }
  return found;
}

describe("a release build", () => {
  it("opens every page that is not written down as closed", () => {
    const closedByMistake = PAGES.map((page) => page.pattern).filter(
      (pattern) => !isPageOpen(pattern) && !isDeclaredClosed(pattern),
    );

    expect(closedByMistake).toEqual([]);
  });

  it("keeps closed what is written down as closed", () => {
    const stale = Object.keys(CLOSED_PAGES).filter(
      (pattern) => !PAGES.some((page) => page.pattern === pattern) || isPageOpen(pattern),
    );
    const openSamples = PAGES.map((page) => page.pattern).filter(
      (pattern) => isDeclaredClosed(pattern) && isPageOpen(pattern),
    );

    expect(stale).toEqual([]);
    expect(openSamples).toEqual([]);
  });

  it("builds only addresses that open, or that lead to a page written down as closed", () => {
    const sections = Object.values(SESSION_PANELS)
      .filter((section) => section !== SESSION_PANELS.INSIGHTS)
      .map((section) => ({
        key: `studioSession ${section}`,
        href: STUDIO_ROUTES.studioSession("x", section),
      }));
    const broken = [...DESTINATIONS, ...sections].filter(({ href }) => {
      const pattern = pageOf(href);
      return pattern === undefined || (!isPageOpen(pattern) && !isDeclaredClosed(pattern));
    });

    expect(broken).toEqual([]);
  });

  it("offers no menu entry that does not open, apart from the ones written down", () => {
    const entries = APP_AREAS.flatMap((area) => area.groups.flatMap((group) => group.items))
      .concat(ACCOUNT_NAV_ITEM)
      .filter((item) => item.mode !== NAV_MODES.FIXTURE);
    const broken = entries.map((item) => item.href).filter((href) => !isOpen(href));

    expect(broken.filter((href) => !isDeclaredClosed(pageOf(href) ?? href))).toEqual([]);
  });

  it("sends every notification to a screen that opens", () => {
    // A new target or kind on the server fails the type here until it is listed.
    const targets: Record<InboxItemDto["targetType"], true> = {
      CLASS: true,
      EXAM_ROUND: true,
      VIDEO_ASSIGNMENT: true,
      EXAM_ATTEMPT: true,
      CLASS_POST: true,
      LIVE_CHALLENGE: true,
    };
    const broken = Object.keys(INBOX_BACKEND_KINDS).flatMap((kind) =>
      Object.keys(targets)
        .map((targetType) => {
          const item = { id: "x", kind, targetType, targetId: "x" } as InboxItemDto;
          return toInboxEntry(item, NOTIFICATION_ROUTES.notifications).href;
        })
        .filter((href) => !isOpen(href)),
    );

    expect(broken).toEqual([]);
  });

  it("names a closed address only in sample screens and in links that hide themselves", () => {
    const found = filesNamingClosed();
    const unexplained = [...found].filter(([file]) => !(file in MAY_NAME_CLOSED));
    const stale = Object.keys(MAY_NAME_CLOSED).filter((file) => !found.has(file));

    expect(Object.fromEntries(unexplained)).toEqual({});
    expect(stale).toEqual([]);
  });
});
