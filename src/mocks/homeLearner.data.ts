import type { InstructorPreviewSnapshot } from "@/entities/instructor/model/instructorPreviewStorage";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { learnerVideoRounds } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import { ASSIGNMENT_KINDS, ASSIGNMENT_STATUS } from "@/entities/examRounds/examRounds.constants";
import type { AssignmentItem } from "@/entities/examRounds/examRounds.types";
import { learnerDeliveries } from "@/entities/learning/assessment/assessmentRuntime.selectors";
import {
  LEARNER_ROUND_KINDS,
  LEARNER_ROUND_STATUSES,
  type LearnerRoundStatus,
} from "@/entities/learning/assessment/learnerRounds.constants";
import {
  byDue,
  learnerResults,
  learnerRounds,
  type LearnerResult,
  type LearnerRound,
} from "@/entities/learning/assessment/learnerRounds.selectors";
import type { LearnerHome, LearnerHomeResult } from "@/entities/learning/home/home.types";
import { learnerMemberId } from "@/entities/learning/preview/learnerPreview.constants";
import {
  DAILY_GOAL_MINUTES,
  REVIEW_CARD_TYPES,
  REVIEW_STATES,
} from "@/entities/learning/review/review.constants";
import {
  dayQueue,
  learnerCards,
  learnerLogs,
  sentenceCardSettings,
  streakDays,
  studyDayOf,
} from "@/entities/learning/review/review.selectors";
import type { SeedUser } from "./auth.seed";
import { homeBlock } from "./homeBlock";
import { recentLibraryVideos } from "./videoLibrary.handlers";

const TO_DO_LIMIT = 5;
const UPCOMING_LIMIT = 3;
const RESULTS_LIMIT = 4;
const CLASSES_LIMIT = 20;
const DUE_CARDS_LIMIT = 5;
const RECENT_VIDEOS_LIMIT = 4;
const MS_PER_MINUTE = 60_000;

const WIRE_STATUSES: Record<LearnerRoundStatus, AssignmentItem["status"]> = {
  [LEARNER_ROUND_STATUSES.TO_DO]: ASSIGNMENT_STATUS.TO_DO,
  [LEARNER_ROUND_STATUSES.IN_PROGRESS]: ASSIGNMENT_STATUS.IN_PROGRESS,
  [LEARNER_ROUND_STATUSES.UPCOMING]: ASSIGNMENT_STATUS.UPCOMING,
  [LEARNER_ROUND_STATUSES.HANDED_IN]: ASSIGNMENT_STATUS.HANDED_IN,
  [LEARNER_ROUND_STATUSES.MISSED]: ASSIGNMENT_STATUS.MISSED,
};
const OPEN_STATUSES = new Set<LearnerRoundStatus>([
  LEARNER_ROUND_STATUSES.TO_DO,
  LEARNER_ROUND_STATUSES.IN_PROGRESS,
]);

function assignmentItem(round: LearnerRound): AssignmentItem {
  return {
    id: round.id,
    kind: round.kind === LEARNER_ROUND_KINDS.VIDEO ? ASSIGNMENT_KINDS.VIDEO : ASSIGNMENT_KINDS.EXAM,
    name: round.name,
    title: round.examTitle,
    classId: round.classId,
    className: round.className,
    opensAt: round.opensAt || undefined,
    publishedAt: round.publishedAt,
    closesAt: round.closesAt || undefined,
    dueAt: round.dueAt || undefined,
    status: WIRE_STATUSES[round.status],
    late: round.isLate,
  };
}

function resultItem(result: LearnerResult): LearnerHomeResult {
  return {
    attemptId: result.attemptId,
    name: result.name,
    examTitle: result.examTitle,
    className: result.className,
    submittedAt: result.submittedAt,
    late: result.isLate,
    resultStatus: result.score === undefined ? "WAITING" : "RELEASED",
    score: result.score,
    maxScore: result.maximum,
  };
}

/** The exams and video lessons of the signed-in student, as the sample's learner screens read them. */
function studentWork(model: InstructorModel, now: string, user: SeedUser) {
  const memberId = learnerMemberId(user.id);
  const deliveries = learnerDeliveries(model, {
    userId: user.id,
    name: user.displayName,
    now,
    available: true,
    institutionalLearnerId: memberId,
    memberId,
  });
  return {
    rounds: [...learnerRounds(deliveries, now), ...learnerVideoRounds(model, memberId, now)].sort(byDue),
    results: learnerResults(deliveries),
  };
}

function assignmentsBlock(rounds: readonly LearnerRound[]) {
  const open = rounds.filter((round) => OPEN_STATUSES.has(round.status));
  const upcoming = rounds.filter((round) => round.status === LEARNER_ROUND_STATUSES.UPCOMING);
  return {
    toDo: open.length,
    toDoItems: open.slice(0, TO_DO_LIMIT).map(assignmentItem),
    upcoming: upcoming.length,
    upcomingItems: upcoming.slice(0, UPCOMING_LIMIT).map(assignmentItem),
    videosDone: rounds.filter(
      (round) =>
        round.kind === LEARNER_ROUND_KINDS.VIDEO && round.status === LEARNER_ROUND_STATUSES.HANDED_IN,
    ).length,
  };
}

function resultsBlock(results: readonly LearnerResult[]) {
  const rounds = new Set(results.map((result) => result.roundId));
  const released = new Set(
    results.filter((result) => result.score !== undefined).map((result) => result.roundId),
  );
  // One paper per round counts, so retakes do not weigh a round twice.
  const shares = results.flatMap((result) =>
    result.isCounted && result.score !== undefined && result.maximum ? [result.score / result.maximum] : [],
  );
  return {
    handedIn: rounds.size,
    waiting: rounds.size - released.size,
    averageShare: shares.length ? shares.reduce((sum, share) => sum + share, 0) / shares.length : undefined,
    items: results.slice(0, RESULTS_LIMIT).map(resultItem),
  };
}

function classesBlock(model: InstructorModel, memberId: string, rounds: readonly LearnerRound[]) {
  const mine = model.teachingCohorts
    .filter((group) => group.members.some((member) => member.id === memberId))
    .toSorted((a, b) => Number(a.personal.archived) - Number(b.personal.archived));
  return {
    total: mine.length,
    items: mine.slice(0, CLASSES_LIMIT).map((group) => ({
      classId: group.id,
      name: group.name,
      teacherName: group.instructorName,
      archived: group.personal.archived,
      toDo: rounds.filter((round) => round.classId === group.id && OPEN_STATUSES.has(round.status)).length,
    })),
  };
}

function videosBlock(userId: string) {
  const videos = recentLibraryVideos(userId).map(({ version: _version, ...video }) => video);
  // The one to continue is the last opened video that was left part way.
  const continueWatching = videos.find((video) => (video.resumePositionMs ?? 0) > 0);
  return {
    continueWatching,
    recent: videos.filter((video) => video !== continueWatching).slice(0, RECENT_VIDEOS_LIMIT),
  };
}

/** The student home summed up from the sample, block by block. */
export function mockLearnerHome(snapshot: InstructorPreviewSnapshot | null, user: SeedUser): LearnerHome {
  const memberId = learnerMemberId(user.id);
  const read = <T>(build: (model: InstructorModel, now: string) => T) =>
    homeBlock(() => {
      if (!snapshot) throw new Error("The sample is not saved in this browser.");
      return build(snapshot.model, snapshot.classNow);
    });
  return {
    assignments: read((model, now) => assignmentsBlock(studentWork(model, now, user).rounds)),
    results: read((model, now) => resultsBlock(studentWork(model, now, user).results)),
    classes: read((model, now) => classesBlock(model, memberId, studentWork(model, now, user).rounds)),
    review: read((model, now) => {
      const due = dayQueue(model, memberId, now);
      return {
        due: due.length,
        learned: learnerCards(model, memberId).filter((card) => card.state === REVIEW_STATES.REVIEW).length,
        next: due.slice(0, DUE_CARDS_LIMIT).map((card) => ({
          id: card.id,
          cardType: card.cardType === REVIEW_CARD_TYPES.SENTENCE ? "SENTENCE" : "WORD",
          text: card.surface,
        })),
      };
    }),
    streak: read((model, now) => ({
      days: streakDays(model, memberId, now),
      studiedToday: learnerLogs(model, memberId).some(
        (log) => studyDayOf(log.reviewedAt) === studyDayOf(now),
      ),
    })),
    videos: homeBlock(() => videosBlock(user.id)),
    studyTime: read((model, now) => ({
      minutesToday: Math.round(
        learnerLogs(model, memberId)
          .filter((log) => studyDayOf(log.reviewedAt) === studyDayOf(now))
          .reduce((sum, log) => sum + log.durationMs, 0) / MS_PER_MINUTE,
      ),
      goalMinutes: sentenceCardSettings(model, memberId).dailyGoalMinutes ?? DAILY_GOAL_MINUTES.DEFAULT,
    })),
  };
}
