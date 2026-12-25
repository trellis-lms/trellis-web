import { canReadTeachingCohort } from "@/entities/instructor/groups/teachingGroups.preview";
import type { InstructorPreviewSnapshot } from "@/entities/instructor/model/instructorPreviewStorage";
import { INSTRUCTOR_PERSONAS } from "@/entities/instructor/model/instructor.constants";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { PARTICIPATION, SESSION_STATES } from "@/entities/instructor/sessions/assessmentSession.constants";
import {
  participationStatus,
  sessionProgress,
} from "@/entities/instructor/sessions/assessmentSession.selectors";
import type { AssessmentSession } from "@/entities/instructor/sessions/assessmentSession.types";
import { LESSON_STATUSES, lessonListItems } from "@/entities/instructor/videoLessons/videoLessons.list";
import { ROUND_MODES, ROUND_STATES } from "@/entities/examRounds/examRounds.constants";
import type { TeacherHome, TeacherHomeRound } from "@/entities/learning/home/home.types";
import type { SeedUser } from "./auth.seed";
import { homeBlock } from "./homeBlock";

const ROUNDS_LIMIT = 5;
const LESSONS_LIMIT = 4;
const CLASSES_LIMIT = 20;

const LIVE_STATES = new Set<string>([SESSION_STATES.OPEN, SESSION_STATES.SCHEDULED]);
const WIRE_STATES: Record<AssessmentSession["state"], TeacherHomeRound["state"]> = {
  draft: ROUND_STATES.DRAFT,
  scheduled: ROUND_STATES.SCHEDULED,
  open: ROUND_STATES.OPEN,
  closed: ROUND_STATES.CLOSED,
  cancelled: ROUND_STATES.CANCELLED,
  archived: ROUND_STATES.ARCHIVED,
};
const WIRE_MODES: Record<AssessmentSession["settings"]["mode"], TeacherHomeRound["mode"]> = {
  exam: ROUND_MODES.EXAM,
  practice: ROUND_MODES.PRACTICE,
  homework: ROUND_MODES.HOMEWORK,
};

const classNamesOf = (model: InstructorModel, session: AssessmentSession) => {
  const ids = new Set(session.participants.map((participant) => participant.cohortId));
  return model.teachingCohorts.filter((group) => ids.has(group.id)).map((group) => group.name);
};

function roundsBlock(model: InstructorModel, userId: string) {
  const rounds = model.standaloneAssessments
    .filter((exam) => exam.ownerId === userId)
    .flatMap((exam) => {
      const latest = exam.revisions.at(-1);
      if (!latest) return [];
      return model.assessmentSessions
        .filter((session) => session.assessmentId === exam.id)
        .map((session) => ({ session, title: latest.title, progress: sessionProgress(model, session) }));
    });
  // Papers to mark first, then rounds still running, then rounds whose results are ready to release.
  const urgency = ({ session, progress }: (typeof rounds)[number]) =>
    progress.pending ? 0 : LIVE_STATES.has(session.state) ? 1 : progress.ready ? 2 : 3;
  const attention = rounds.filter((round) => urgency(round) < 3).toSorted((a, b) => urgency(a) - urgency(b));
  return {
    toGrade: rounds.reduce((sum, round) => sum + round.progress.pending, 0),
    live: rounds.filter((round) => LIVE_STATES.has(round.session.state)).length,
    total: attention.length,
    items: attention.slice(0, ROUNDS_LIMIT).map(({ session, title, progress }): TeacherHomeRound => {
      const { name, mode, opensAt, closesAt, dueAt } = session.settings;
      return {
        id: session.id,
        name,
        examTitle: title,
        mode: WIRE_MODES[mode],
        state: WIRE_STATES[session.state],
        classNames: classNamesOf(model, session),
        opensAt: opensAt || undefined,
        closesAt: closesAt || undefined,
        dueAt: dueAt || undefined,
        participants: progress.participants,
        submitted: progress.submitted,
        toGrade: progress.pending,
        ready: progress.ready,
        totalPoints: progress.maximum,
        averageShare:
          progress.average === null || !progress.maximum ? undefined : progress.average / progress.maximum,
      };
    }),
  };
}

function lessonsBlock(model: InstructorModel, userId: string, now: string) {
  const running = lessonListItems(model, userId, now)
    .filter((item) => item.status === LESSON_STATUSES.ACTIVE)
    .toSorted(
      (a, b) => b.overdue - a.overdue || (a.current?.dueAt ?? "").localeCompare(b.current?.dueAt ?? ""),
    );
  return {
    running: running.length,
    overdueStudents: running.reduce((sum, item) => sum + item.overdue, 0),
    items: running.slice(0, LESSONS_LIMIT).map((item) => ({
      lessonId: item.lesson.id,
      title: item.lesson.title,
      classNames: item.classNames,
      dueAt: item.current?.dueAt ?? now,
      completed: item.figures.completed,
      students: item.figures.students,
      overdue: item.overdue,
    })),
  };
}

function classesBlock(model: InstructorModel) {
  const open = model.teachingCohorts.filter(
    (group) => canReadTeachingCohort(INSTRUCTOR_PERSONAS.PERSONAL, group) && !group.personal.archived,
  );
  const toGrade = (classId: string) =>
    model.assessmentSessions
      .filter((session) => session.state !== SESSION_STATES.CANCELLED)
      .reduce(
        (sum, session) =>
          sum +
          session.participants.filter(
            (participant) =>
              participant.cohortId === classId &&
              participationStatus(model, session, participant) === PARTICIPATION.PENDING,
          ).length,
        0,
      );
  return {
    total: open.length,
    students: new Set(open.flatMap((group) => group.members.map((member) => member.id))).size,
    items: open.slice(0, CLASSES_LIMIT).map((group) => ({
      classId: group.id,
      name: group.name,
      students: group.members.length,
      toGrade: toGrade(group.id),
    })),
  };
}

/** The teacher home summed up from the sample, block by block. */
export function mockTeacherHome(snapshot: InstructorPreviewSnapshot | null, user: SeedUser): TeacherHome {
  const read = <T>(build: (model: InstructorModel, now: string) => T) =>
    homeBlock(() => {
      if (!snapshot) throw new Error("The sample is not saved in this browser.");
      return build(snapshot.model, snapshot.classNow);
    });
  return {
    rounds: read((model) => roundsBlock(model, user.id)),
    lessons: read((model, now) => lessonsBlock(model, user.id, now)),
    classes: read((model) => classesBlock(model)),
  };
}
