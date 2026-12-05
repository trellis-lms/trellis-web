import { createPracticeLibrary } from "../library/practiceLibrary.fixtures";
import { createSkillEvidence } from "../personalization/personalization.fixtures";
import { LEARNING_GOALS } from "../personalization/personalization.constants";
import { LEARNER_NOW } from "./learnerPreview.constants";
import { createPrivacyRequests } from "../privacy/privacy.fixtures";
/** In-memory learner samples; replace with scoped learning/practice contracts at integration. No answer keys. */
import { CATALOG_COURSES, COURSE_DETAIL } from "../courses/course.fixtures";
import {
  LEARNER_COURSE_SLUGS as C,
  LEARNER_IDENTITIES,
  LEARNER_SOURCE_STATES as S,
} from "./learnerPreview.constants";
import type { LearnerPreviewModel, LearnerCourse } from "./learnerPreview.types";
export function createLearnerPreviewModel(): LearnerPreviewModel {
  const chinese = CATALOG_COURSES.find((item) => item.slug === C.CHINESE),
    english = CATALOG_COURSES.find((item) => item.slug === C.ENGLISH),
    research = CATALOG_COURSES.find((item) => item.slug === C.RESEARCH);
  const courses: LearnerCourse[] = [];
  if (chinese)
    courses.push({
      slug: chinese.slug,
      title: chinese.title,
      language: chinese.language,
      art: chinese.art,
      learnerId: LEARNER_IDENTITIES.learner.id,
      enrollmentId: "enrollment-foundations",
      version: "sample-v1",
      active: true,
      published: true,
      progress: 35,
      currentLessonId: "numbers-dates",
      lessons: [
        {
          id: "greetings",
          title: "Everyday greetings",
          minutes: 8,
          paragraphs: [
            "你好 means hello. 您好 is a polite greeting. Use it when speaking respectfully to someone you have just met.",
          ],
          sourceIds: ["source-greetings"],
          published: true,
          completed: true,
          prerequisiteId: null,
        },
        {
          id: "numbers-dates",
          title: "Numbers and dates",
          minutes: 10,
          paragraphs: [
            "周末 means weekend. 我周末通常去图书馆 means I usually go to the library at the weekend.",
            "通常 describes a habit. Keep a short example sentence with each new expression.",
          ],
          sourceIds: ["source-weekend"],
          published: true,
          completed: false,
          prerequisiteId: "greetings",
        },
        {
          id: "future-lesson",
          title: "Making plans",
          minutes: 12,
          paragraphs: [],
          sourceIds: [],
          published: false,
          completed: false,
          prerequisiteId: null,
        },
      ],
    });
  if (english)
    courses.push({
      slug: english.slug,
      title: english.title,
      language: english.language,
      art: english.art,
      learnerId: LEARNER_IDENTITIES.learner.id,
      enrollmentId: "enrollment-everyday",
      version: "sample-v1",
      active: true,
      published: true,
      progress: 40,
      currentLessonId: "tools-resources",
      lessons: COURSE_DETAIL.modules
        .flatMap((module) => module.lessons)
        .filter((lesson) => lesson.body?.length)
        .map((lesson) => ({
          id: lesson.id,
          title: lesson.title,
          minutes: 6,
          paragraphs: [...(lesson.body ?? [])],
          sourceIds: ["source-tools"],
          published: true,
          completed: false,
          prerequisiteId: null,
        })),
    });
  if (research)
    courses.push({
      slug: research.slug,
      title: research.title,
      language: research.language,
      art: research.art,
      learnerId: LEARNER_IDENTITIES.otherLearner.id,
      enrollmentId: "enrollment-research",
      version: "sample-v1",
      active: true,
      published: true,
      progress: 10,
      currentLessonId: "meeting-summary",
      lessons: [
        {
          id: "meeting-summary",
          title: "A short meeting summary",
          minutes: 9,
          paragraphs: ["我们今天讨论了项目。我们决定先整理资料。下周我们再见面。"],
          sourceIds: ["source-meeting"],
          published: true,
          completed: false,
          prerequisiteId: null,
        },
      ],
    });
  return {
    examGoals: [],
    prepReceipts: [],
    mistakeNotes: [],
    prepQuotas: {},
    studySessions: [],
    skills: createSkillEvidence(),
    tutorExchanges: [],
    tutorReports: [],
    pronunciationAttempts: [],
    privacyRequests: createPrivacyRequests(),
    revision: 1,
    library: createPracticeLibrary(),
    recallLog: [],
    courses,
    sources: [
      {
        id: "source-greetings",
        courseSlug: C.CHINESE,
        lessonId: "greetings",
        version: "sample-v1",
        title: "Everyday greeting notes",
        paragraph: "你好 means hello. 您好 is a polite greeting.",
        state: S.AVAILABLE,
      },
      {
        id: "source-weekend",
        courseSlug: C.CHINESE,
        lessonId: "numbers-dates",
        version: "sample-v1",
        title: "Weekend study handout",
        paragraph: "周末 means weekend. 我周末通常去图书馆 means I usually go to the library at the weekend.",
        state: S.AVAILABLE,
      },
      {
        id: "source-tools",
        courseSlug: C.ENGLISH,
        lessonId: "tools-resources",
        version: "sample-v1",
        title: "Learning resources guide",
        paragraph:
          "Pick a dictionary that shows example sentences, not just glosses. Review a little each day.",
        state: S.AVAILABLE,
      },
      {
        id: "source-meeting",
        courseSlug: C.RESEARCH,
        lessonId: "meeting-summary",
        version: "sample-v1",
        title: "Business meeting notes",
        paragraph: "我们决定先整理资料。下周我们再见面。",
        state: S.AVAILABLE,
      },
    ],
    preferences: Object.fromEntries(
      Object.values(LEARNER_IDENTITIES).map((actor) => [
        actor.id,
        {
          revision: 1,
          updatedAt: LEARNER_NOW,
          goal: LEARNING_GOALS.BALANCED,
          personalization: false,
          voice: false,
          tutorHistory: false,
          dailyMinutes: 15,
        },
      ]),
    ),
    officialResults: [
      {
        learnerId: LEARNER_IDENTITIES.learner.id,
        courseSlug: C.CHINESE,
        title: "Sample completed knowledge check",
        score: 8,
        max: 10,
      },
    ],
  };
}
