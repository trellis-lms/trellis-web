/*
 * The rest of the sample teacher's week, added after `sessionStory`: three more classes (one already
 * archived), three more exams, and rounds in every state so each Teaching list shows a spread. Classes
 * and rounds are built here, after the first story, so the ids and the numbers the student walk relies
 * on (Minh Anh's rounds, session-1 to session-11) do not move. Built through the same commands the
 * screens use. Replaced by the real contracts when they land.
 */
import { SAMPLE_EXAMS } from "@/entities/learning/examText/examText.fixtures";
import {
  INTEGRITY_KINDS,
  SESSION_LATE_POLICIES,
  SUBMIT_KINDS,
} from "@/entities/learning/assessment/assessmentRuntime.constants";
import { EXAMPLE_TEACHER } from "@/entities/learning/assessment/runtimeActor";
import type { AssessmentSource } from "@/entities/learning/assessment/assessmentDefinition.types";
import { ASSESSMENT_SOURCE_KINDS as SOURCE } from "@/entities/learning/assessment/assessmentDefinition.constants";
import { applyPersonalClassCommand } from "../groups/personalClass.preview";
import { CLASS_INVITATION_STATES, PERSONAL_CLASS_ACTIONS } from "../groups/teachingGroups.constants";
import { LEARNER_ACTIONS } from "../learners/learnerManagement.constants";
import { withActivity } from "../learners/learnerManagement.preview";
import {
  INSTRUCTOR_NOW,
  INSTRUCTOR_OUTCOMES,
  INSTRUCTOR_PERSONAS,
  INSTRUCTOR_SCOPES,
} from "../model/instructor.constants";
import type { InstructorActor, InstructorModel, SampleOwner } from "../model/instructor.types";
import type { ClassInvitation, TeachingCohort } from "../groups/teachingGroups.types";
import { SESSION_ACTIONS as A, SESSION_MODES } from "./assessmentSession.constants";
import { seatInOpenRounds } from "./sessionRoster.preview";
import {
  STORY_IDS,
  WRITING_EXAM,
  bank,
  create,
  release,
  settingsFor,
  step,
  unwrap,
  withAttempts,
  withExam,
} from "./sessionStory.fixtures";

export const CLASSROOM_IDS = {
  CLASS_IT: "personal-class-it10",
  CLASS_IELTS: "personal-class-ielts",
  CLASS_MATH: "personal-class-math9",
  CLASS_READING: STORY_IDS.CLASS_READING,
  MATH_BANK: "bank-math-9",
  VOCABULARY_BANK: "bank-english-vocabulary",
  NETWORKS_BANK: "bank-it-networks",
  /** The one open writing round of the IELTS class: video lessons end with it. */
  IELTS_WRITING_ROUND: "session-16",
} as const;

/** Closed rounds that video lessons end with, so a lesson can show a student who missed its exam. */
export const CLOSED_QUIZ_NAMES = {
  IELTS: "English vocabulary · Unit 5 quiz",
  READING: "English vocabulary · Sintel quiz",
} as const;

const SUSPEND_REASONS = {
  OMAR: "Nghỉ ốm dài ngày, phụ huynh xin tạm dừng.",
  TUAN: "Tạm dừng đến khi hoàn tất học phí kỳ này.",
} as const;
/** A student who sits a second class: the same person must read as one row on the Students page. */
const SHARED_MEMBERS = {
  JAMIE: { id: "1004", name: "Jamie Park" },
  OMAR: { id: "1013", name: "Omar Haddad" },
  SAM: { id: "1005", name: "Sam Rivera" },
  PRIYA: { id: "1012", name: "Priya Shah" },
} as const;
const IT_MEMBERS = [
  { id: "1031", name: "Nguyễn Gia Bảo" },
  { id: "1032", name: "Trần Thu Hà" },
  { id: "1033", name: "Lê Quốc Huy" },
  { id: "1034", name: "Phạm Ngọc Lan" },
  { id: "1035", name: "Hoàng Đức Tài" },
  { id: "1036", name: "Vũ Khánh Linh" },
] as const;
const IELTS_MEMBERS = [
  { id: "1041", name: "Đặng Hoàng Nam" },
  { id: "1042", name: "Bùi Thanh Tâm" },
  { id: "1043", name: "Ngô Minh Châu" },
  { id: "1044", name: "Đỗ Anh Tuấn" },
  SHARED_MEMBERS.SAM,
  SHARED_MEMBERS.PRIYA,
] as const;
const MATH_MEMBERS = [
  { id: "1051", name: "Lý Bảo Châu" },
  { id: "1052", name: "Phan Gia Hân" },
  SHARED_MEMBERS.JAMIE,
  SHARED_MEMBERS.OMAR,
] as const;
const LATE_JOINER = { id: "1014", name: "Trịnh Mai Phương" } as const;
const REMOVED_FROM_EVENING = "1024";

const invitation = (
  classId: string,
  number: number,
  code: string,
  state: ClassInvitation["state"],
  expiresAt: string,
  acceptedBy: string | null = null,
): ClassInvitation => ({
  id: `${classId}-invite-${number}`,
  code,
  expiresAt,
  state,
  acceptedBy,
});

function personalClass(
  owner: SampleOwner,
  id: string,
  name: string,
  description: string,
  members: readonly { id: string; name: string }[],
  invitations: ClassInvitation[],
): TeachingCohort {
  return {
    id,
    name,
    scope: INSTRUCTOR_SCOPES.PERSONAL,
    instructorId: owner.id,
    instructorName: owner.name,
    revision: 1,
    members: members.map((member) => ({ ...member })),
    personal: { description, archived: false, formerMembers: [], invitations },
  };
}

/** The writing exam already exists in the first story; a second copy would double it in the exam list. */
function writingSource(model: InstructorModel): AssessmentSource {
  const definition = model.standaloneAssessments.find((item) =>
    item.revisions.some((revision) => revision.title === WRITING_EXAM.title),
  );
  const revision = definition?.revisions.at(-1);
  if (!definition || !revision) throw new Error("Missing sample writing exam");
  return { kind: SOURCE.STANDALONE, assessmentId: definition.id, pinnedRevisionId: revision.id };
}

function suspend(model: InstructorModel, id: string, name: string, reason: string): InstructorModel {
  return withActivity(
    { ...model, suspendedLearners: [...model.suspendedLearners, { id, reason }] },
    {
      action: LEARNER_ACTIONS.SUSPEND,
      actor: EXAMPLE_TEACHER.name,
      target: name,
      reason,
      outcome: "success",
    },
  );
}

export function addClassroomStory(base: InstructorModel, owner: SampleOwner): InstructorModel {
  const actor: InstructorActor = {
    persona: INSTRUCTOR_PERSONAS.PERSONAL,
    userId: owner.id,
    displayName: owner.name,
    now: INSTRUCTOR_NOW,
    outcome: INSTRUCTOR_OUTCOMES.SUCCESS,
  };
  let model: InstructorModel = {
    ...base,
    teachingCohorts: [
      ...base.teachingCohorts,
      personalClass(
        owner,
        CLASSROOM_IDS.CLASS_IT,
        "Tin học 10A · Học kỳ 1",
        "Lớp tin học khối 10, học chiều thứ Tư và thứ Sáu.",
        IT_MEMBERS,
        [
          invitation(
            CLASSROOM_IDS.CLASS_IT,
            1,
            "K7Q4MP",
            CLASS_INVITATION_STATES.ACCEPTED,
            "2026-11-12T02:00:00Z",
            "1036",
          ),
          invitation(
            CLASSROOM_IDS.CLASS_IT,
            2,
            "TW8H3R",
            CLASS_INVITATION_STATES.PENDING,
            "2026-12-09T02:00:00Z",
          ),
        ],
      ),
      personalClass(
        owner,
        CLASSROOM_IDS.CLASS_IELTS,
        "Luyện thi IELTS · tối thứ Ba",
        "Nhóm luyện viết và từ vựng cho kỳ thi IELTS.",
        IELTS_MEMBERS,
        [
          invitation(
            CLASSROOM_IDS.CLASS_IELTS,
            1,
            "N5DX9C",
            CLASS_INVITATION_STATES.REVOKED,
            "2026-11-20T02:00:00Z",
          ),
          invitation(
            CLASSROOM_IDS.CLASS_IELTS,
            2,
            "B2YF6J",
            CLASS_INVITATION_STATES.EXPIRED,
            "2026-11-28T02:00:00Z",
          ),
        ],
      ),
      personalClass(
        owner,
        CLASSROOM_IDS.CLASS_MATH,
        "Toán 9 · Ôn thi vào 10",
        "Lớp ôn đã kết thúc ở học kỳ trước.",
        MATH_MEMBERS,
        [],
      ),
    ],
    questionBanks: [
      ...base.questionBanks,
      bank(CLASSROOM_IDS.MATH_BANK, "Toán 9", SAMPLE_EXAMS.MATH.subject, owner),
      bank(CLASSROOM_IDS.VOCABULARY_BANK, "English vocabulary", SAMPLE_EXAMS.VOCABULARY.subject, owner),
      bank(CLASSROOM_IDS.NETWORKS_BANK, "Tin học · mạng máy tính", SAMPLE_EXAMS.NETWORKS.subject, owner),
    ],
  };
  const math = withExam(model, SAMPLE_EXAMS.MATH, CLASSROOM_IDS.MATH_BANK, actor);
  const vocabulary = withExam(math.model, SAMPLE_EXAMS.VOCABULARY, CLASSROOM_IDS.VOCABULARY_BANK, actor);
  const networks = withExam(vocabulary.model, SAMPLE_EXAMS.NETWORKS, CLASSROOM_IDS.NETWORKS_BANK, actor);
  model = networks.model;

  // Tin học 10A: a marked test, homework half done, a draft, and a retake that opens today.
  const itTest = create(
    model,
    networks.source,
    CLASSROOM_IDS.CLASS_IT,
    settingsFor("Tin học · mạng cơ bản · kiểm tra 15 phút", SESSION_MODES.EXAM, {
      opensAt: "2026-11-26T01:00:00Z",
      closesAt: "2026-11-26T03:00:00Z",
    }),
    actor,
  );
  model = step(itTest.model, itTest.id, A.OPEN, actor);
  model = withAttempts(model, itTest.id, {
    "1031": { kind: "submitted", correct: 8, at: "2026-11-26T01:20:00Z" },
    "1032": { kind: "submitted", correct: 9, at: "2026-11-26T01:18:00Z" },
    "1033": {
      kind: "submitted",
      correct: 6,
      at: "2026-11-26T01:25:00Z",
      record: { minutes: 15, submitKind: SUBMIT_KINDS.TIME_UP },
    },
    "1034": {
      kind: "submitted",
      correct: 4,
      at: "2026-11-26T01:29:00Z",
      record: {
        minutes: 14,
        leaves: [
          { kind: INTEGRITY_KINDS.TAB_HIDDEN, minutesBeforeHandIn: 9, secondsAway: 45 },
          { kind: INTEGRITY_KINDS.WINDOW_BLUR, minutesBeforeHandIn: 5, secondsAway: 20 },
        ],
      },
    },
    "1035": {
      kind: "submitted",
      correct: 7,
      at: "2026-11-26T01:27:00Z",
      record: {
        minutes: 15,
        submitKind: SUBMIT_KINDS.LEAVE_LIMIT,
        leaves: [
          { kind: INTEGRITY_KINDS.TAB_HIDDEN, minutesBeforeHandIn: 12, secondsAway: 30 },
          { kind: INTEGRITY_KINDS.TAB_HIDDEN, minutesBeforeHandIn: 8, secondsAway: 75 },
          { kind: INTEGRITY_KINDS.FULLSCREEN_EXIT, minutesBeforeHandIn: 4, secondsAway: 0 },
        ],
      },
    },
    "1036": { kind: "absent" },
  });
  model = release(step(model, itTest.id, A.CLOSE, actor), itTest.id, actor);
  const itHomework = create(
    model,
    networks.source,
    CLASSROOM_IDS.CLASS_IT,
    settingsFor("Tin học · mạng cơ bản · bài tập về nhà", SESSION_MODES.HOMEWORK, {
      opensAt: "2026-12-02T01:00:00Z",
      closesAt: "2026-12-10T15:00:00Z",
      dueAt: "2026-12-09T15:00:00Z",
    }),
    actor,
  );
  model = step(itHomework.model, itHomework.id, A.OPEN, actor);
  model = withAttempts(model, itHomework.id, {
    "1031": { kind: "submitted", correct: 9, at: "2026-12-02T10:30:00Z" },
    "1032": { kind: "submitted", correct: 8, at: "2026-12-02T12:10:00Z" },
    "1033": { kind: "inProgress", startedAt: "2026-12-03T01:40:00Z", expiresAt: "2026-12-03T03:00:00Z" },
  });
  model = create(
    model,
    networks.source,
    CLASSROOM_IDS.CLASS_IT,
    settingsFor("Tin học · ôn tập mạng · luyện tập", SESSION_MODES.PRACTICE, { opensAt: "", closesAt: "" }),
    actor,
  ).model;
  const itRetake = create(
    model,
    networks.source,
    CLASSROOM_IDS.CLASS_IT,
    settingsFor("Tin học · mạng cơ bản · kiểm tra lại", SESSION_MODES.EXAM, {
      opensAt: "2026-12-03T07:00:00Z",
      closesAt: "2026-12-03T09:00:00Z",
    }),
    actor,
  );
  model = step(itRetake.model, itRetake.id, A.SCHEDULE, actor);

  // IELTS: essays waiting to be marked, one marked but not released, and a closed quiz to release.
  const ielts = create(
    model,
    writingSource(model),
    CLASSROOM_IDS.CLASS_IELTS,
    settingsFor("English writing · IELTS task 1", SESSION_MODES.HOMEWORK, {
      opensAt: "2026-12-01T01:00:00Z",
      closesAt: "2026-12-10T15:00:00Z",
      dueAt: "2026-12-08T15:00:00Z",
    }),
    actor,
  );
  if (ielts.id !== CLASSROOM_IDS.IELTS_WRITING_ROUND)
    throw new Error("The IELTS writing round id moved: update CLASSROOM_IDS");
  model = step(ielts.model, ielts.id, A.OPEN, actor);
  model = withAttempts(
    model,
    ielts.id,
    {
      "1041": {
        kind: "submitted",
        correct: 2,
        at: "2026-12-01T14:00:00Z",
        essay: { points: 8, feedback: "Bố cục rõ ràng. Thêm một câu mở đầu nêu mục đích của biểu đồ." },
      },
      "1042": { kind: "submitted", correct: 1, at: "2026-12-02T09:15:00Z" },
      "1043": { kind: "submitted", correct: 2, at: "2026-12-02T15:40:00Z" },
      "1005": {
        kind: "submitted",
        correct: 2,
        at: "2026-12-02T16:05:00Z",
        essay: { points: 6, feedback: "Đủ ý nhưng lặp từ nhiều. Dùng thêm từ nối giữa các câu." },
      },
    },
    actor,
  );
  const vocabularyQuiz = create(
    model,
    vocabulary.source,
    CLASSROOM_IDS.CLASS_IELTS,
    settingsFor(CLOSED_QUIZ_NAMES.IELTS, SESSION_MODES.HOMEWORK, {
      opensAt: "2026-11-27T01:00:00Z",
      closesAt: "2026-12-01T15:00:00Z",
      // Two students hand in after this, so the round shows a late paper.
      dueAt: "2026-11-28T15:00:00Z",
      lateSubmission: SESSION_LATE_POLICIES.UNTIL_CLOSE,
    }),
    actor,
  );
  model = step(vocabularyQuiz.model, vocabularyQuiz.id, A.OPEN, actor);
  model = withAttempts(model, vocabularyQuiz.id, {
    "1041": { kind: "submitted", correct: 8, at: "2026-11-27T12:00:00Z" },
    "1042": {
      kind: "submitted",
      correct: 6,
      at: "2026-11-28T03:30:00Z",
      record: { minutes: 22, deviceChange: true },
    },
    "1043": { kind: "submitted", correct: 9, at: "2026-11-28T13:20:00Z" },
    "1044": {
      kind: "submitted",
      correct: 5,
      at: "2026-11-29T02:10:00Z",
      record: {
        minutes: 18,
        networkChange: true,
        leaves: [{ kind: INTEGRITY_KINDS.TAB_HIDDEN, minutesBeforeHandIn: 10, secondsAway: 100 }],
      },
    },
    "1005": { kind: "submitted", correct: 7, at: "2026-11-29T09:45:00Z" },
    "1012": { kind: "absent" },
  });
  model = step(model, vocabularyQuiz.id, A.CLOSE, actor);
  const vocabularyRetake = create(
    model,
    vocabulary.source,
    CLASSROOM_IDS.CLASS_IELTS,
    settingsFor("English vocabulary · Unit 5 retake", SESSION_MODES.EXAM, {
      opensAt: "2026-12-10T02:00:00Z",
      closesAt: "2026-12-10T04:00:00Z",
    }),
    actor,
  );
  model = step(vocabularyRetake.model, vocabularyRetake.id, A.SCHEDULE, actor);

  // Toán 9: a finished term. One test released and archived, one extra test cancelled, then the class closes.
  const mathTest = create(
    model,
    math.source,
    CLASSROOM_IDS.CLASS_MATH,
    settingsFor("Toán 9 · phương trình bậc nhất · kiểm tra", SESSION_MODES.EXAM, {
      opensAt: "2026-09-20T01:00:00Z",
      closesAt: "2026-09-20T03:00:00Z",
    }),
    actor,
  );
  model = step(mathTest.model, mathTest.id, A.OPEN, actor);
  model = withAttempts(model, mathTest.id, {
    "1051": { kind: "submitted", correct: 9, at: "2026-09-20T01:35:00Z" },
    "1052": { kind: "submitted", correct: 7, at: "2026-09-20T01:40:00Z" },
    "1004": { kind: "submitted", correct: 5, at: "2026-09-20T01:50:00Z" },
    "1013": { kind: "absent" },
  });
  model = step(
    release(step(model, mathTest.id, A.CLOSE, actor), mathTest.id, actor),
    mathTest.id,
    A.ARCHIVE,
    actor,
  );
  const mathExtra = create(
    model,
    math.source,
    CLASSROOM_IDS.CLASS_MATH,
    settingsFor("Toán 9 · kiểm tra bổ sung", SESSION_MODES.EXAM, {
      opensAt: "2026-09-27T01:00:00Z",
      closesAt: "2026-09-27T03:00:00Z",
    }),
    actor,
  );
  model = step(step(mathExtra.model, mathExtra.id, A.SCHEDULE, actor), mathExtra.id, A.CANCEL, actor);
  const mathClass = model.teachingCohorts.find((item) => item.id === CLASSROOM_IDS.CLASS_MATH);
  if (!mathClass) throw new Error("Missing sample class");
  model = unwrap(
    applyPersonalClassCommand(
      model,
      {
        kind: PERSONAL_CLASS_ACTIONS.ARCHIVE,
        cohortId: mathClass.id,
        expectedRevision: mathClass.revision,
      },
      actor,
    ),
  );

  // The exam of a finished video lesson in the reading club: Minh Anh did the lesson but missed this.
  const sintelQuiz = create(
    model,
    vocabulary.source,
    CLASSROOM_IDS.CLASS_READING,
    settingsFor(CLOSED_QUIZ_NAMES.READING, SESSION_MODES.HOMEWORK, {
      opensAt: "2026-11-24T01:00:00Z",
      closesAt: "2026-11-30T15:00:00Z",
    }),
    actor,
  );
  model = step(sintelQuiz.model, sintelQuiz.id, A.OPEN, actor);
  model = withAttempts(model, sintelQuiz.id, {
    "1002": { kind: "absent" },
    "1021": { kind: "submitted", correct: 9, at: "2026-11-27T13:10:00Z" },
    "1025": { kind: "submitted", correct: 7, at: "2026-11-28T09:30:00Z" },
    "1026": { kind: "absent" },
    "1027": { kind: "absent" },
  });
  model = step(model, sintelQuiz.id, A.CLOSE, actor);

  return withRosterChanges(model, actor);
}

/** Late joiners, a student who left and two suspended students, after the rounds so no old roster shifts. */
function withRosterChanges(base: InstructorModel, actor: InstructorActor): InstructorModel {
  const joined: InstructorModel = {
    ...base,
    teachingCohorts: base.teachingCohorts.map((cohort) =>
      cohort.id === STORY_IDS.CLASS_FOUNDATIONS
        ? { ...cohort, revision: cohort.revision + 1, members: [...cohort.members, { ...LATE_JOINER }] }
        : cohort,
    ),
  };
  let model = seatInOpenRounds(joined, STORY_IDS.CLASS_FOUNDATIONS, LATE_JOINER.id, INSTRUCTOR_NOW);
  const evening = model.teachingCohorts.find((item) => item.id === STORY_IDS.CLASS_EVENING);
  if (!evening) throw new Error("Missing sample class");
  model = unwrap(
    applyPersonalClassCommand(
      model,
      {
        kind: PERSONAL_CLASS_ACTIONS.REMOVE_MEMBER,
        cohortId: evening.id,
        expectedRevision: evening.revision,
        memberId: REMOVED_FROM_EVENING,
      },
      actor,
    ),
  );
  model = suspend(model, SHARED_MEMBERS.OMAR.id, SHARED_MEMBERS.OMAR.name, SUSPEND_REASONS.OMAR);
  model = suspend(model, "1044", "Đỗ Anh Tuấn", SUSPEND_REASONS.TUAN);
  return model;
}
