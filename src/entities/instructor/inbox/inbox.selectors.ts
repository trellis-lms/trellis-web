import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { LearnerResult, LearnerRound } from "@/entities/learning/assessment/learnerRounds.selectors";
import {
  LEARNER_RESULT_STATUSES as RESULT,
  LEARNER_ROUND_KINDS as KIND,
  LEARNER_ROUND_STATUSES as STATUS,
} from "@/entities/learning/assessment/learnerRounds.constants";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { dayKey } from "@/shared/lib/format";
import { RELEASE_FEATURES } from "@/shared/lib/releaseFeatures";
import { newMessageItems } from "@/entities/messaging/messaging.selectors";
import { postsForStudent } from "../classPosts/classPosts.preview";
import { assignedLesson } from "../videoLessons/videoLessons.selectors";
import { INBOX_DAY_GROUPS, INBOX_KINDS, INBOX_WEEK_DAYS, type InboxDayGroup } from "./inbox.constants";
import type { InboxItem, InboxRead, Reminder } from "./inbox.types";

const itemId = (kind: string, ref: string) => `${kind}:${ref}`;
const newestFirst = (a: InboxItem, b: InboxItem) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id);

/** A message nobody can open must not ring the bell either. */
const messageItems = (model: InstructorModel, personId: string) =>
  RELEASE_FEATURES.messaging ? newMessageItems(model, personId) : [];

/** The teacher's inbox: students who joined a class with a code, hand-ins waiting for a grade, and new messages. */
export function teacherInbox(model: InstructorModel, teacherId: string, nowIso: string): InboxItem[] {
  const own = model.teachingCohorts.filter((cohort) => cohort.instructorId === teacherId);
  const ownIds = new Set(own.map((cohort) => cohort.id));
  const joins = own.flatMap((cohort) =>
    (cohort.personal?.invitations ?? []).flatMap((invite) => {
      const member = cohort.members.find((item) => item.id === invite.acceptedBy);
      // Seeded joins carry no time; only a join made in the app has one to show.
      return invite.acceptedAt && member && invite.acceptedAt <= nowIso
        ? [
            {
              id: itemId(INBOX_KINDS.STUDENT_JOINED, invite.id),
              kind: INBOX_KINDS.STUDENT_JOINED,
              at: invite.acceptedAt,
              href: STUDIO_ROUTES.studioCohort(cohort.id),
              subject: member.name,
              context: cohort.name,
            },
          ]
        : [];
    }),
  );
  const handIns = model.gradingSubmissions
    .filter((item) => ownIds.has(item.cohortId) && !item.grades.length && item.submittedAt <= nowIso)
    .map<InboxItem>((item) => ({
      id: itemId(INBOX_KINDS.HAND_IN, item.id),
      kind: INBOX_KINDS.HAND_IN,
      at: item.submittedAt,
      href: STUDIO_ROUTES.studioSubmission(item.id),
      subject: item.learnerName,
      context: own.find((cohort) => cohort.id === item.cohortId)?.name,
    }));
  return [...joins, ...handIns, ...messageItems(model, teacherId)].sort(newestFirst);
}

/** The reminders one piece of work sent to this student. */
function reminderItems(
  work: { id: string; reminders?: readonly Reminder[] },
  studentId: string,
  nowIso: string,
  target: Pick<InboxItem, "href" | "subject">,
): InboxItem[] {
  return (work.reminders ?? [])
    .filter((reminder) => reminder.studentIds.includes(studentId) && reminder.at <= nowIso)
    .map((reminder) => ({
      ...target,
      id: itemId(INBOX_KINDS.REMINDER, `${work.id}:${reminder.at}`),
      kind: INBOX_KINDS.REMINDER,
      at: reminder.at,
      note: reminder.text,
    }));
}

/** The student's inbox: rounds and lessons that opened for them, results the teacher released, reminders, class posts, and new messages. */
export function studentInbox(
  model: InstructorModel,
  studentId: string,
  rounds: readonly LearnerRound[],
  results: readonly LearnerResult[],
  nowIso: string,
): InboxItem[] {
  const opened = rounds
    .map((round) => ({ round, at: round.opensAt || round.publishedAt || "" }))
    .filter(({ round, at }) => round.status !== STATUS.UPCOMING && at && at <= nowIso)
    .map<InboxItem>(({ round, at }) => ({
      id: itemId(INBOX_KINDS.ROUND_OPENED, round.id),
      kind: INBOX_KINDS.ROUND_OPENED,
      at,
      href:
        round.kind === KIND.VIDEO
          ? LEARNING_ROUTES.videoAssignment(round.id)
          : LEARNING_ROUTES.assignment(round.id),
      subject: round.name,
      context: round.className,
    }));
  const releases = new Map(
    model.assessmentSessions.flatMap((session) =>
      session.releases.flatMap((release) =>
        release.attemptId ? [[release.attemptId, release.at] as const] : [],
      ),
    ),
  );
  // One release action stamps every attempt it publishes with the same time, so a student hears once
  // per round per release, and lands on the attempt whose score counts.
  const releasedAt = new Map(
    results.flatMap((result) => {
      const at = releases.get(result.attemptId);
      return result.status === RESULT.RELEASED && at && at <= nowIso
        ? [[`${result.roundId}:${at}`, { result, at }] as const]
        : [];
    }),
  );
  const released = [...releasedAt].map<InboxItem>(([ref, { result, at }]) => {
    const counted = results.find((item) => item.roundId === result.roundId && item.isCounted) ?? result;
    return {
      id: itemId(INBOX_KINDS.RESULT_RELEASED, ref),
      kind: INBOX_KINDS.RESULT_RELEASED,
      at,
      href: LEARNING_ROUTES.result(counted.attemptId),
      subject: result.name,
      context: result.className,
    };
  });
  // Changes of the video lessons the student's classes were given; a cancelled one keeps its opening notice.
  const lessonNews = model.videoAssignments.flatMap((assignment) => {
    const cohort = model.teachingCohorts.find(
      (item) => assignment.cohortIds.includes(item.id) && item.members.some((m) => m.id === studentId),
    );
    if (!cohort) return [];
    const href = LEARNING_ROUTES.videoAssignment(assignment.id),
      subject = assignedLesson(model, assignment)?.title ?? "",
      context = cohort.name;
    const item = (kind: InboxItem["kind"], at: string, to: string = href): InboxItem => ({
      id: itemId(kind, kind === INBOX_KINDS.ROUND_OPENED ? assignment.id : `${assignment.id}:${at}`),
      kind,
      at,
      href: to,
      subject,
      context,
    });
    const { opensAt, cancelledAt, dueChangedAt } = assignment;
    return [
      ...(cancelledAt && opensAt <= cancelledAt ? [item(INBOX_KINDS.ROUND_OPENED, opensAt)] : []),
      ...(cancelledAt
        ? [item(INBOX_KINDS.ASSIGNMENT_CANCELLED, cancelledAt, LEARNING_ROUTES.assignments)]
        : []),
      ...(dueChangedAt ? [item(INBOX_KINDS.DUE_DATE_CHANGED, dueChangedAt)] : []),
    ];
  });
  const reminders = [
    ...model.videoAssignments.flatMap((assignment) =>
      reminderItems(assignment, studentId, nowIso, {
        href: LEARNING_ROUTES.videoAssignment(assignment.id),
        subject: assignedLesson(model, assignment)?.title ?? "",
      }),
    ),
    ...model.assessmentSessions.flatMap((session) =>
      reminderItems(session, studentId, nowIso, {
        href: LEARNING_ROUTES.assignment(session.id),
        subject: session.settings.name,
      }),
    ),
  ];
  const posts = postsForStudent(model, studentId)
    .filter((post) => post.publishedAt <= nowIso)
    .map<InboxItem>((post) => ({
      id: itemId(INBOX_KINDS.CLASS_POST, post.id),
      kind: INBOX_KINDS.CLASS_POST,
      at: post.publishedAt,
      href: LEARNING_ROUTES.classPost(post.id),
      subject: post.title,
      context: post.className,
    }));
  return [
    ...opened,
    ...lessonNews,
    ...released,
    ...reminders,
    ...posts,
    ...messageItems(model, studentId),
  ].sort(newestFirst);
}

export function unreadIds(
  items: readonly InboxItem[],
  reads: readonly InboxRead[],
  recipientId: string,
): Set<string> {
  const read = new Set(reads.filter((item) => item.recipientId === recipientId).map((item) => item.itemId));
  return new Set(items.filter((item) => !read.has(item.id)).map((item) => item.id));
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Which group of the page an item falls in, by calendar day in the app's time zone. */
export function inboxDayGroup(at: string, nowIso: string): InboxDayGroup {
  if (dayKey(at) === dayKey(nowIso)) return INBOX_DAY_GROUPS.TODAY;
  return Date.parse(nowIso) - Date.parse(at) < INBOX_WEEK_DAYS * DAY_MS
    ? INBOX_DAY_GROUPS.WEEK
    : INBOX_DAY_GROUPS.EARLIER;
}
