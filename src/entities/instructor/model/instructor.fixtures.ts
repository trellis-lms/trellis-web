import { createSelfStudyStory } from "@/entities/learning/selfStudy/selfStudy.fixtures";
import { INITIAL_ACTIVITY } from "../learners/learnerManagement.fixtures";
import { createTeachingCohorts } from "../groups/teachingGroups.fixtures";
import { EXAMPLE_TEACHER } from "@/entities/learning/assessment/runtimeActor";
import { addClassroomStory } from "../sessions/classroomStory.fixtures";
import { addTeachingStory } from "../sessions/sessionStory.fixtures";
import { addClassPostStory } from "../classPosts/classPosts.fixtures";
import { addVideoLessonStory } from "../videoLessons/videoLessons.fixtures";
import { createEmptyMessagingState, createMessagingState } from "@/entities/messaging/messaging.fixtures";
import type { InstructorModel, SampleOwner } from "./instructor.types";

/** Used when nobody is signed in, so the sample still has one consistent owner. */
const DEFAULT_SAMPLE_OWNER: SampleOwner = EXAMPLE_TEACHER;

/** The store with nothing in it: every key the teacher's screens read, and no sample content. */
function emptyInstructorModel(contentNamespace: string): InstructorModel {
  return {
    contentImports: [],
    standaloneAssessments: [],
    standaloneSequence: 1,
    questionBanks: [],
    groupSequence: 1,
    assessmentSessions: [],
    sessionSequence: 1,
    assessmentAttempts: [],
    activity: [INITIAL_ACTIVITY],
    activitySequence: 2,
    gradingSubmissions: [],
    gradingRubrics: [],
    gradeSequence: 1,
    questionBank: [],
    questionFamilies: [],
    contentNamespace,
    questionSequence: 1,
    teachingCohorts: [],
    videoLessons: [],
    videoAssignments: [],
    videoProgress: [],
    reviewCards: [],
    reviewLogs: [],
    exerciseAttempts: [],
    sentenceCardSettings: [],
    reviewGuideSeen: [],
    startGuideHidden: [],
    reviewGameRuns: [],
    selfStudySets: [],
    selfStudyRuns: [],
    mistakeRetries: [],
    inboxReads: [],
    messaging: createEmptyMessagingState(),
    videoSequence: 1,
    classPosts: [],
    classPostSequence: 1,
  };
}

export function createInstructorModel(
  contentNamespace = "",
  owner: SampleOwner = DEFAULT_SAMPLE_OWNER,
): InstructorModel {
  const base = emptyInstructorModel(contentNamespace);
  const taught = addTeachingStory({ ...base, teachingCohorts: createTeachingCohorts(owner) }, owner);
  const story = addClassPostStory(addVideoLessonStory(addClassroomStory(taught, owner), owner));
  return { ...story, ...createSelfStudyStory(), messaging: createMessagingState(story.teachingCohorts) };
}

/** A store with no sample at all: what a brand-new teacher and their students start from. */
export function createBlankInstructorModel(contentNamespace: string): InstructorModel {
  return emptyInstructorModel(contentNamespace);
}

export function createGuestInstructorModel(): InstructorModel {
  return emptyInstructorModel("");
}
