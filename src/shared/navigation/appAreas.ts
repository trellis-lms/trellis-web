import { ADMIN_ENTRY_PERMISSIONS, PERMISSIONS } from "@/entities/auth/auth.constants";
import { ADMIN_ROUTES } from "@/shared/constants/routes/admin.routes";
import { ADMIN_PREVIEW_ROUTES as P } from "@/shared/constants/routes/adminPreview.routes";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { CALENDAR_ROUTES } from "@/shared/constants/routes/calendar.routes";
import { CLASSROOM_ROUTES } from "@/shared/constants/routes/classroom.routes";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { NOTIFICATION_ROUTES } from "@/shared/constants/routes/notification.routes";
import { OVERVIEW_ROUTES } from "@/shared/constants/routes/overview.routes";
import { PRACTICE_MODE_ROUTES } from "@/shared/constants/routes/practiceMode.routes";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { STUDY_PACK_ROUTES } from "@/shared/constants/routes/studyPack.routes";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { WORKBOOK_ROUTES } from "@/shared/constants/routes/workbook.routes";
import { AREA_IDS, NAV_MODES } from "./appAreas.constants";
import type { AreaDef, NavItemDef, RouteRule } from "./appAreas.types";

const LIVE = NAV_MODES.LIVE;
const FIXTURE = NAV_MODES.FIXTURE;

/**
 * The one answer to "which areas exist, who may enter them, and which are released". The header,
 * the sidebars, the mode switch, the proxy gates and the post-sign-in landing all derive from this
 * list (`appAreas.utils.ts`), so a new page is registered here and nowhere else. Order matters:
 * the first area a user may enter and that has an open entry is where they land.
 *
 * Kept free of React and of icon components so the proxy can import it.
 */
export const APP_AREAS: readonly AreaDef[] = [
  {
    id: AREA_IDS.LEARNER,
    entry: null,
    routes: [
      { prefix: LEARNING_ROUTES.learn, feature: "learning" },
      { prefix: "/assessments", feature: "learning" },
      { prefix: LEARNING_ROUTES.search, feature: "search" },
      { prefix: OVERVIEW_ROUTES.home, feature: "overview" },
      { prefix: VIDEO_STUDY_ROUTES.library, feature: "video" },
      { prefix: CALENDAR_ROUTES.home, feature: null },
      { prefix: NOTIFICATION_ROUTES.notifications, feature: null },
      { prefix: AUTH_ROUTES.account, feature: null },
      { prefix: "/learner-preview", feature: "learnerPreview" },
    ],
    groups: [
      {
        titleKey: null,
        items: [
          {
            labelKey: "video",
            href: VIDEO_STUDY_ROUTES.library,
            icon: "clapperboard",
            matchDescendants: true,
          },
          { labelKey: "calendar", href: CALENDAR_ROUTES.home, icon: "calendar" },
          {
            labelKey: "adminNotifications",
            href: NOTIFICATION_ROUTES.notifications,
            icon: "bell",
            permission: PERMISSIONS.NOTIFICATION_READ,
            matchDescendants: true,
          },
          { labelKey: "dashboard", href: LEARNING_ROUTES.learn, icon: "home", mode: LIVE },
          { labelKey: "myCourses", href: LEARNING_ROUTES.myCourses, icon: "bookOpen", mode: LIVE },
          { labelKey: "myClasses", href: LEARNING_ROUTES.myClasses, icon: "users", mode: LIVE },
          {
            labelKey: "assignmentsAndTests",
            href: LEARNING_ROUTES.assignments,
            icon: "clipboardCheck",
            mode: LIVE,
            matchDescendants: true,
          },
          {
            labelKey: "results",
            href: LEARNING_ROUTES.results,
            icon: "listChecks",
            matchDescendants: true,
          },
          { labelKey: "catalog", href: LEARNING_ROUTES.catalog, icon: "layoutGrid", mode: LIVE },
          {
            labelKey: "messages",
            href: LEARNING_ROUTES.learnMessages,
            icon: "messageSquare",
            hasDot: true,
            mode: LIVE,
          },
          { labelKey: "dashboard", href: R.home, icon: "home", mode: FIXTURE },
          { labelKey: "myCourses", href: R.courses, icon: "bookOpen", mode: FIXTURE, matchDescendants: true },
          { labelKey: "myClasses", href: R.classes, icon: "users", mode: FIXTURE, matchDescendants: true },
          {
            labelKey: "assignmentsAndTests",
            href: LEARNING_ROUTES.assignments,
            icon: "clipboardCheck",
            mode: FIXTURE,
            matchDescendants: true,
          },
          { labelKey: "catalog", href: LEARNING_ROUTES.catalog, icon: "library", mode: FIXTURE },
          {
            labelKey: "messages",
            href: LEARNING_ROUTES.learnMessages,
            icon: "messageSquare",
            hasDot: true,
            mode: FIXTURE,
          },
          { labelKey: "classroom", href: CLASSROOM_ROUTES.learning, icon: "messageSquare", mode: FIXTURE },
        ],
      },
      {
        titleKey: "selfStudy",
        items: [
          { labelKey: "progress", href: LEARNING_ROUTES.learnProgress, icon: "barChart3", mode: LIVE },
          { labelKey: "achievements", href: LEARNING_ROUTES.learnAchievements, icon: "award" },
          { labelKey: "notes", href: LEARNING_ROUTES.learnNotes, icon: "fileText" },
          { labelKey: "bookmarks", href: LEARNING_ROUTES.learnBookmarks, icon: "bookmark" },
          { labelKey: "studyPlan", href: LEARNING_ROUTES.learnStudyPlan, icon: "calendar", mode: LIVE },
          {
            labelKey: "practiceModes",
            href: PRACTICE_MODE_ROUTES.learning,
            icon: "rotateCcw",
            mode: FIXTURE,
          },
          { labelKey: "studyPacks", href: STUDY_PACK_ROUTES.learning, icon: "bookOpen", mode: FIXTURE },
          { labelKey: "progress", href: R.progress, icon: "barChart3", mode: FIXTURE },
          { labelKey: "studyPlan", href: R.studyPlan, icon: "calendar", mode: FIXTURE },
          {
            labelKey: "practiceLibrary",
            href: R.library,
            icon: "library",
            mode: FIXTURE,
            matchDescendants: true,
          },
          { labelKey: "workbooks", href: WORKBOOK_ROUTES.learning, icon: "bookOpen", mode: FIXTURE },
          { labelKey: "revisions", href: WORKBOOK_ROUTES.revisions, icon: "rotateCcw", mode: FIXTURE },
          {
            labelKey: "practiceReview",
            href: R.review,
            icon: "rotateCcw",
            mode: FIXTURE,
            matchDescendants: true,
          },
          {
            labelKey: "aiTutor",
            href: R.tutor,
            icon: "messageSquare",
            mode: FIXTURE,
            matchDescendants: true,
          },
          {
            labelKey: "pronunciation",
            href: R.pronunciation,
            icon: "mic",
            mode: FIXTURE,
            matchDescendants: true,
          },
          {
            labelKey: "privacy",
            href: R.settings,
            icon: "shieldCheck",
            mode: FIXTURE,
            matchDescendants: true,
          },
        ],
      },
    ],
  },
  {
    id: AREA_IDS.INSTRUCTOR,
    entry: null,
    routes: [
      { prefix: STUDIO_ROUTES.studio, feature: "studio" },
      { prefix: "/preview", feature: "studio" },
    ],
    groups: [
      {
        titleKey: null,
        items: [
          { labelKey: "dashboard", href: STUDIO_ROUTES.studioHome, icon: "home" },
          { labelKey: "messages", href: STUDIO_ROUTES.studioMessages, icon: "messageSquare", hasDot: true },
        ],
      },
      {
        titleKey: "teachingManagement",
        items: [
          { labelKey: "myClasses", href: STUDIO_ROUTES.studioCohorts, icon: "users" },
          { labelKey: "assignments", href: STUDIO_ROUTES.studioAssignments, icon: "notebookPen" },
          {
            labelKey: "assessments",
            href: STUDIO_ROUTES.studioAssessments,
            icon: "clipboardCheck",
            matchDescendants: true,
            // A round of an exam is reached from the exam, so its pages keep "Exams" lit.
            alsoMatches: [STUDIO_ROUTES.studioSessions],
          },
          { labelKey: "learners", href: STUDIO_ROUTES.studioLearners, icon: "users" },
        ],
      },
      {
        titleKey: "contentTools",
        items: [
          { labelKey: "myCourses", href: STUDIO_ROUTES.studio, icon: "bookOpen" },
          { labelKey: "questionBank", href: STUDIO_ROUTES.studioQuestionBank, icon: "library" },
        ],
      },
      {
        titleKey: "reports",
        items: [
          { labelKey: "analytics", href: STUDIO_ROUTES.studioAnalytics, icon: "barChart3" },
          { labelKey: "certificates", href: STUDIO_ROUTES.studioCertificates, icon: "award" },
          { labelKey: "activity", href: STUDIO_ROUTES.studioActivity, icon: "fileText" },
        ],
      },
    ],
  },
  {
    id: AREA_IDS.ADMIN,
    entry: ADMIN_ENTRY_PERMISSIONS,
    routes: [
      { prefix: SITE_ROUTES.admin, feature: null },
      { prefix: P.root, feature: "adminPreview" },
    ],
    groups: [
      {
        titleKey: null,
        items: [
          {
            labelKey: "adminDashboard",
            href: SITE_ROUTES.admin,
            icon: "layoutDashboard",
            permission: PERMISSIONS.NOTIFICATION_MANAGE,
          },
          {
            labelKey: "adminNotifications",
            href: ADMIN_ROUTES.notifications,
            icon: "megaphone",
            permission: PERMISSIONS.NOTIFICATION_MANAGE,
          },
          {
            labelKey: "adminUsers",
            href: ADMIN_ROUTES.users,
            icon: "users",
            permission: PERMISSIONS.USER_READ,
            matchDescendants: true,
          },
          {
            labelKey: "settings",
            href: ADMIN_ROUTES.maintenance,
            matchDescendants: true,
            icon: "settings",
            permission: PERMISSIONS.MAINTENANCE_MANAGE,
          },
        ],
      },
      {
        titleKey: "fixtures",
        items: (
          [
            { labelKey: "adminRoles", href: P.roles, icon: "shieldCheck", matchDescendants: true },
            { labelKey: "adminPermissions", href: P.permissions, icon: "lockKeyhole" },
            { labelKey: "adminGrants", href: P.grants, icon: "listChecks" },
            { labelKey: "adminOrganizations", href: P.organizations, icon: "layers", matchDescendants: true },
            { labelKey: "adminCohorts", href: P.cohorts, icon: "users", matchDescendants: true },
            { labelKey: "adminCourses", href: P.courses, icon: "bookOpen", matchDescendants: true },
            { labelKey: "adminAudit", href: P.audit, icon: "history" },
            { labelKey: "adminPrivacy", href: P.privacy, icon: "lockKeyhole", matchDescendants: true },
            { labelKey: "adminSettings", href: P.settings, icon: "settings" },
            { labelKey: "adminFlags", href: P.flags, icon: "listChecks" },
            { labelKey: "adminAnnouncements", href: P.announcements, icon: "bell", matchDescendants: true },
            { labelKey: "adminOperations", href: P.events, icon: "history", matchDescendants: true },
            { labelKey: "adminProviders", href: P.aiProviders, icon: "sparkles", matchDescendants: true },
            { labelKey: "adminRuns", href: P.aiRuns, icon: "listChecks", matchDescendants: true },
            { labelKey: "adminQuestions", href: P.questions, icon: "bookOpen", matchDescendants: true },
            { labelKey: "adminDatasets", href: P.datasets, icon: "layers", matchDescendants: true },
          ] satisfies NavItemDef[]
        ).map((item): NavItemDef => ({ ...item, mode: FIXTURE })),
      },
    ],
  },
];

/** Reached from every area's footer group, so the sidebar of an area never changes to open it. */
export const ACCOUNT_NAV_ITEM: NavItemDef = {
  labelKey: "account",
  href: AUTH_ROUTES.account,
  icon: "circleUser",
};

/** Gated routes that belong to no sidebar: the public site, shared links and the auth flows. */
export const UNLISTED_ROUTE_RULES: readonly RouteRule[] = [
  { prefix: "/study-packs", feature: "learning" },
  { prefix: "/courses", feature: "catalog" },
  { prefix: "/catalog", feature: "catalog" },
  { prefix: "/pricing", feature: "catalog" },
  { prefix: "/educators", feature: "studio" },
  { prefix: "/resources", feature: "catalog" },
  { prefix: AUTH_ROUTES.register, feature: "registration" },
  { prefix: AUTH_ROUTES.verifyEmail, feature: "registration" },
  { prefix: AUTH_ROUTES.forgotPassword, feature: "passwordRecovery" },
  { prefix: AUTH_ROUTES.resetPassword, feature: "passwordRecovery" },
];

/**
 * Screens that are the work itself (the video study screen, the exam text builder): the same shell, with the sidebar
 * collapsed and the page filling the panel, instead of a different shell.
 */
export const FOCUS_ROUTE_PREFIXES: readonly string[] = [
  `${VIDEO_STUDY_ROUTES.library}/`,
  STUDIO_ROUTES.studioAssessmentFromText,
];
