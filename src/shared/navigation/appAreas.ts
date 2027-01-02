import { ADMIN_ENTRY_PERMISSIONS, PERMISSIONS } from "@/entities/auth/auth.constants";
import {
  isAssessmentMocked,
  isClassesMocked,
  isHomeMocked,
  isInboxMocked,
  isLiveChallengeMocked,
  isMistakesMocked,
  isPracticeMocked,
  isReviewMocked,
  isRoundsMocked,
  isVideoLessonsMocked,
  MOCK_DOMAIN,
} from "@/mocks/domains";
import { ADMIN_ROUTES } from "@/shared/constants/routes/admin.routes";
import { ADMIN_PREVIEW_ROUTES as P } from "@/shared/constants/routes/adminPreview.routes";
import { EXAM_LINK_ROUTES } from "@/shared/constants/routes/examLink.routes";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { NOTIFICATION_ROUTES } from "@/shared/constants/routes/notification.routes";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { AREA_SWITCHES as SWITCH } from "@/shared/lib/featureFlags";
import { AREA_IDS, NAV_ACTIONS, NAV_MODES } from "./appAreas.constants";
import type { AreaDef, NavActionDef, NavEntryDef, NavItemDef, RouteRule, SwitchRule } from "./appAreas.types";

const FIXTURE = NAV_MODES.FIXTURE;

/**
 * Who may read posted announcements (`/notifications?view=notices` and one announcement below it), as the
 * API decides. Students and teachers get their news in the inbox and usually hold neither, so the link to
 * the list is drawn and the screens open only for these.
 */
export const ANNOUNCEMENT_READERS = [PERMISSIONS.NOTIFICATION_READ, PERMISSIONS.NOTIFICATION_MANAGE] as const;

/**
 * The studio screens that call the API stay open while the rest of the studio is unreleased. Mocked,
 * they are sample screens like their neighbours and follow the studio gate.
 */
const INTEGRATED_STUDIO_ROUTES: readonly RouteRule[] = [
  ...(isAssessmentMocked()
    ? []
    : [
        { prefix: STUDIO_ROUTES.studioAssessments, feature: null },
        { prefix: STUDIO_ROUTES.studioQuestionBank, feature: null },
        // Importing still writes to the sample store.
        { prefix: STUDIO_ROUTES.studioQuestionImport, feature: "studio" as const },
      ]),
  ...(isClassesMocked() ? [] : [{ prefix: STUDIO_ROUTES.studioCohorts, feature: null }]),
  ...(isRoundsMocked()
    ? []
    : [
        { prefix: STUDIO_ROUTES.studioSessions, feature: null },
        { prefix: STUDIO_ROUTES.studioGradebook, feature: null },
      ]),
  ...(isVideoLessonsMocked() ? [] : [{ prefix: STUDIO_ROUTES.studioVideoLessons, feature: null }]),
  // `/studio` itself only sends the visitor on to the home.
  ...(isHomeMocked()
    ? []
    : [
        { prefix: STUDIO_ROUTES.studio, feature: null, isExact: true },
        { prefix: STUDIO_ROUTES.studioHome, feature: null },
      ]),
  ...(isLiveChallengeMocked() ? [] : [{ prefix: STUDIO_ROUTES.studioLiveChallenges, feature: null }]),
  ...(isInboxMocked() ? [] : [{ prefix: STUDIO_ROUTES.studioNotifications, feature: null }]),
];

/** The learner screens that call the API, open the same way while the rest of learning is unreleased. */
const INTEGRATED_LEARNER_ROUTES: readonly RouteRule[] = [
  ...(isHomeMocked() ? [] : [{ prefix: LEARNING_ROUTES.learn, feature: null, isExact: true }]),
  ...(isLiveChallengeMocked() ? [] : [{ prefix: LEARNING_ROUTES.liveChallenges, feature: null }]),
  ...(isClassesMocked() ? [] : [{ prefix: LEARNING_ROUTES.myClasses, feature: null }]),
  ...(isReviewMocked() ? [] : [{ prefix: LEARNING_ROUTES.review, feature: null }]),
  ...(isPracticeMocked() ? [] : [{ prefix: LEARNING_ROUTES.practice, feature: null }]),
  ...(isMistakesMocked() ? [] : [{ prefix: LEARNING_ROUTES.mistakes, feature: null }]),
  ...(isRoundsMocked()
    ? []
    : [
        { prefix: LEARNING_ROUTES.results, feature: null },
        { prefix: LEARNING_ROUTES.assignments, feature: null },
        // The video lesson under the same path has its own switch.
        {
          prefix: LEARNING_ROUTES.videoAssignments,
          feature: isVideoLessonsMocked() ? ("learning" as const) : null,
        },
      ]),
];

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
      { prefix: LEARNING_ROUTES.learnMessages, feature: "messaging" },
      { prefix: VIDEO_STUDY_ROUTES.library, feature: "video" },
      { prefix: NOTIFICATION_ROUTES.notifications, feature: null },
      { prefix: AUTH_ROUTES.account, feature: null },
      ...INTEGRATED_LEARNER_ROUTES,
    ],
    groups: [
      {
        titleKey: null,
        items: [
          { labelKey: "dashboard", href: LEARNING_ROUTES.learn, icon: "home" },
          {
            labelKey: "video",
            href: VIDEO_STUDY_ROUTES.library,
            icon: "clapperboard",
            matchDescendants: true,
          },
          {
            labelKey: "myClasses",
            href: LEARNING_ROUTES.myClasses,
            icon: "users",
            matchDescendants: true,
          },
          {
            labelKey: "assignmentsAndTests",
            href: LEARNING_ROUTES.assignments,
            icon: "clipboardCheck",
            matchDescendants: true,
          },
          {
            labelKey: "results",
            href: LEARNING_ROUTES.results,
            icon: "listChecks",
            matchDescendants: true,
          },
          {
            labelKey: "vocabulary",
            href: LEARNING_ROUTES.reviewWords,
            icon: "library",
            matchDescendants: true,
          },
          { labelKey: "messages", href: LEARNING_ROUTES.learnMessages, icon: "messageSquare", hasDot: true },
        ],
      },
      {
        titleKey: "selfStudy",
        foldable: true,
        items: [
          {
            labelKey: "practiceReview",
            href: LEARNING_ROUTES.review,
            icon: "rotateCcw",
            alsoMatches: [LEARNING_ROUTES.reviewSession()],
          },
          {
            labelKey: "mistakes",
            href: LEARNING_ROUTES.mistakes,
            icon: "bookX",
            matchDescendants: true,
          },
          {
            labelKey: "selfStudy",
            href: LEARNING_ROUTES.practice,
            mockDomain: MOCK_DOMAIN.PRACTICE,
            icon: "notebookPen",
            matchDescendants: true,
          },
          { labelKey: "videoLibrary", href: VIDEO_STUDY_ROUTES.publicList, icon: "library" },
        ],
      },
    ],
  },
  {
    id: AREA_IDS.INSTRUCTOR,
    entry: [PERMISSIONS.TEACH],
    landsFirst: true,
    routes: [
      { prefix: STUDIO_ROUTES.studio, feature: "studio" },
      { prefix: STUDIO_ROUTES.studioMessages, feature: "messaging" },
      ...INTEGRATED_STUDIO_ROUTES,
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
          {
            labelKey: "myClasses",
            href: STUDIO_ROUTES.studioCohorts,
            icon: "users",
            matchDescendants: true,
          },
          {
            labelKey: "assessments",
            href: STUDIO_ROUTES.studioAssessments,
            icon: "clipboardCheck",
            matchDescendants: true,
            // A round of an exam is reached from the exam, so its pages keep "Exams" lit.
            alsoMatches: [STUDIO_ROUTES.studioSessions],
          },
          { labelKey: "gradebook", href: STUDIO_ROUTES.studioGradebook, icon: "listChecks" },
          {
            labelKey: "videoLessons",
            href: STUDIO_ROUTES.studioVideoLessons,
            icon: "clapperboard",
            matchDescendants: true,
          },
          {
            labelKey: "learners",
            href: STUDIO_ROUTES.studioLearners,
            icon: "graduationCap",
            matchDescendants: true,
          },
        ],
      },
      {
        titleKey: "contentTools",
        items: [
          {
            labelKey: "questionBank",
            href: STUDIO_ROUTES.studioQuestionBank,
            icon: "library",
            matchDescendants: true,
          },
        ],
      },
      {
        titleKey: null,
        items: [
          { labelKey: "activity", href: STUDIO_ROUTES.studioActivity, icon: "fileText", mode: FIXTURE },
        ],
      },
    ],
  },
  {
    id: AREA_IDS.ADMIN,
    entry: ADMIN_ENTRY_PERMISSIONS,
    routes: [
      { prefix: SITE_ROUTES.admin, feature: null },
      { prefix: P.root, feature: "adminPreview", isSampleOnly: true },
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
            mockDomain: MOCK_DOMAIN.NOTIFICATION,
          },
          {
            labelKey: "adminUsers",
            href: ADMIN_ROUTES.users,
            icon: "users",
            permission: PERMISSIONS.USER_READ,
            mockDomain: MOCK_DOMAIN.IDENTITY_ADMIN,
            matchDescendants: true,
          },
          {
            labelKey: "adminCaptions",
            href: ADMIN_ROUTES.captionSources,
            icon: "captions",
            permission: PERMISSIONS.CAPTION_SOURCE_MANAGE,
            mockDomain: MOCK_DOMAIN.CAPTION_SOURCES,
          },
          {
            labelKey: "adminTranslation",
            href: ADMIN_ROUTES.translation,
            icon: "languages",
            permission: PERMISSIONS.TRANSLATION_PROVIDER_MANAGE,
            mockDomain: MOCK_DOMAIN.TRANSLATION_PROVIDERS,
          },
          {
            labelKey: "adminVideos",
            href: ADMIN_ROUTES.videos,
            icon: "clapperboard",
            permission: PERMISSIONS.PUBLIC_VIDEO_MODERATE,
            mockDomain: MOCK_DOMAIN.VIDEO,
          },
          {
            labelKey: "adminExamDevices",
            href: ADMIN_ROUTES.examDevices,
            icon: "lockKeyhole",
            permission: PERMISSIONS.EXAM_DEVICE_READ,
            mockDomain: MOCK_DOMAIN.ROUNDS,
          },
          {
            labelKey: "adminFeedback",
            href: ADMIN_ROUTES.feedback,
            icon: "messageSquare",
            permission: PERMISSIONS.FEEDBACK_MANAGE,
            mockDomain: MOCK_DOMAIN.FEEDBACK,
          },
          {
            labelKey: "adminEmail",
            href: ADMIN_ROUTES.email,
            icon: "mail",
            permission: PERMISSIONS.MAIL_SETTINGS_MANAGE,
            mockDomain: MOCK_DOMAIN.MAIL_SETTINGS,
          },
          {
            labelKey: "adminAudit",
            href: ADMIN_ROUTES.audit,
            icon: "history",
            permission: PERMISSIONS.AUDIT_READ,
            mockDomain: MOCK_DOMAIN.AUDIT,
          },
          {
            labelKey: "settings",
            href: ADMIN_ROUTES.maintenance,
            matchDescendants: true,
            icon: "settings",
            alsoMatches: [ADMIN_ROUTES.signIn, ADMIN_ROUTES.seo],
            // Either permission opens a section of the page, and both may read the first one.
            permission: [PERMISSIONS.MAINTENANCE_MANAGE, PERMISSIONS.SETTINGS_READ, PERMISSIONS.SEO_MANAGE],
            mockDomain: MOCK_DOMAIN.MAINTENANCE,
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

const FEEDBACK_NAV_ACTION: NavActionDef = {
  labelKey: "feedback",
  icon: "lightbulb",
  action: NAV_ACTIONS.FEEDBACK,
};

/** The foot of every area's sidebar and phone menu, in order. */
export const FOOTER_NAV_ENTRIES: readonly NavEntryDef[] = [FEEDBACK_NAV_ACTION, ACCOUNT_NAV_ITEM];

/** Gated routes that belong to no sidebar: the public site, shared links and the auth flows. */
export const UNLISTED_ROUTE_RULES: readonly RouteRule[] = [
  { prefix: "/educators", feature: "studio" },
  { prefix: AUTH_ROUTES.register, feature: "registration" },
  { prefix: AUTH_ROUTES.verifyEmail, feature: "registration" },
  { prefix: AUTH_ROUTES.forgotPassword, feature: "passwordRecovery" },
  { prefix: AUTH_ROUTES.resetPassword, feature: "passwordRecovery" },
];

const EXAMS_ONLY = [SWITCH.EXAMS] as const;
const VIDEO_ONLY = [SWITCH.VIDEO] as const;
const CLASSES_ONLY = [SWITCH.CLASSES] as const;

/**
 * Which screens the server can switch off, on top of the release gates above. Entries, links and
 * the screens themselves all read this list (`switchesOfPath`), so a new screen of a switched area
 * is added here and nowhere else.
 */
export const SWITCHED_ROUTE_RULES: readonly SwitchRule[] = [
  { prefix: LEARNING_ROUTES.myClasses, switches: CLASSES_ONLY },
  { prefix: STUDIO_ROUTES.studioCohorts, switches: CLASSES_ONLY },
  // The to-do list also holds video lessons, so only one exam assignment below it is switched.
  { prefix: LEARNING_ROUTES.assignments, switches: EXAMS_ONLY, isBelowOnly: true },
  { prefix: LEARNING_ROUTES.videoAssignments, switches: VIDEO_ONLY },
  { prefix: VIDEO_STUDY_ROUTES.library, switches: VIDEO_ONLY },
  { prefix: STUDIO_ROUTES.studioVideoLessons, switches: VIDEO_ONLY },
  { prefix: ADMIN_ROUTES.videos, switches: VIDEO_ONLY },
  { prefix: LEARNING_ROUTES.results, switches: EXAMS_ONLY },
  { prefix: LEARNING_ROUTES.practice, switches: EXAMS_ONLY },
  { prefix: LEARNING_ROUTES.liveChallenges, switches: EXAMS_ONLY },
  { prefix: LEARNING_ROUTES.review, switches: [SWITCH.MY_LEARNING, SWITCH.VIDEO] },
  // The notebook is study made of exam questions.
  { prefix: LEARNING_ROUTES.mistakes, switches: [SWITCH.EXAMS, SWITCH.MY_LEARNING] },
  { prefix: STUDIO_ROUTES.studioAssessments, switches: EXAMS_ONLY },
  { prefix: STUDIO_ROUTES.studioSessions, switches: EXAMS_ONLY },
  { prefix: STUDIO_ROUTES.studioAttemptReviews, switches: EXAMS_ONLY },
  { prefix: STUDIO_ROUTES.studioGradebook, switches: EXAMS_ONLY },
  { prefix: STUDIO_ROUTES.studioQuestionBank, switches: EXAMS_ONLY },
  { prefix: STUDIO_ROUTES.studioLiveChallenges, switches: EXAMS_ONLY },
  { prefix: ADMIN_ROUTES.examDevices, switches: EXAMS_ONLY },
  { prefix: EXAM_LINK_ROUTES.root, switches: EXAMS_ONLY },
];

/**
 * Screens whose address is itself a secret or names one: exam links, account links sent by mail and
 * live challenges. Their address never leaves the browser with anything a person sends.
 */
export const SECRET_ADDRESS_PREFIXES: readonly string[] = [
  EXAM_LINK_ROUTES.root,
  AUTH_ROUTES.verifyEmail,
  AUTH_ROUTES.forgotPassword,
  AUTH_ROUTES.resetPassword,
  AUTH_ROUTES.linkAccount,
  LEARNING_ROUTES.liveChallenges,
  STUDIO_ROUTES.studioLiveChallenges,
];

/**
 * Screens that are the work itself (the video study screen, the exam text builder): the same shell, with the sidebar
 * collapsed and the page filling the panel, instead of a different shell.
 */
export const FOCUS_ROUTE_PREFIXES: readonly string[] = [
  `${VIDEO_STUDY_ROUTES.library}/`,
  STUDIO_ROUTES.studioAssessmentFromText,
  `${LEARNING_ROUTES.practice}/`,
];

/** Lists that sit under a focus prefix and keep the ordinary shell. */
export const FOCUS_EXEMPT_PATHS: readonly string[] = [VIDEO_STUDY_ROUTES.publicList];
