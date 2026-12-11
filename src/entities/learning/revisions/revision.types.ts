import type { InstructorActor, InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { RuntimeActor } from "../assessment/assessmentRuntime.types";
export const REVISION_ACTIONS = {
  REQUEST: "requestRevision",
  START: "startRevision",
  SAVE: "saveRevision",
  SUBMIT: "submitRevision",
  TASK: "reviewRevisionTask",
  TEMPLATE: "saveFeedbackTemplate",
} as const;
export const REVISION_STATES = { DRAFT: "draft", SUBMITTED: "submitted" } as const;
export const TASK_STATES = { ADDRESSED: "addressed", CONFIRMED: "confirmed", REOPENED: "reopened" } as const;
export const REVISION_ERRORS = {
  ACCESS: "revisionAccess",
  STALE: "revisionStale",
  REQUIRED: "revisionRequired",
  DEADLINE: "revisionDeadline",
  RELEASE: "revisionRelease",
  STATE: "revisionState",
} as const;
export const REVISION_LIMITS = { TEXT: 20000, TASKS: 20, NOTE: 4000, TITLE: 160, VERSIONS: 100 } as const;
export type FeedbackTask = { id: string; criterionId: string; text: string };
export type RevisionRequest = {
  id: string;
  gradeId: string;
  at: string;
  deadline: string;
  reason: string;
  tasks: FeedbackTask[];
  childId?: string;
};
export type RevisionInfo = {
  rootId: string;
  parentId: string;
  requestId: string;
  number: number;
  authorId: string;
  createdAt: string;
  state: (typeof REVISION_STATES)[keyof typeof REVISION_STATES];
  addressedTaskIds: string[];
  changeNote: string;
};
export type TaskEvent = {
  taskId: string;
  submissionId: string;
  state: (typeof TASK_STATES)[keyof typeof TASK_STATES];
  actorId: string;
  at: string;
  note: string;
};
export type FeedbackTemplate = {
  id: string;
  ownerId: string;
  title: string;
  feedback: string;
  tasks: Omit<FeedbackTask, "id">[];
};
export type RevisionActor = RuntimeActor & { instructor: InstructorActor };
export type RevisionCommand = { submissionId: string; expectedRevision: number } & (
  | { kind: typeof REVISION_ACTIONS.REQUEST; gradeId: string; deadline: string; reason: string }
  | { kind: typeof REVISION_ACTIONS.START; requestId: string }
  | {
      kind: typeof REVISION_ACTIONS.SAVE | typeof REVISION_ACTIONS.SUBMIT;
      response: string;
      addressedTaskIds: string[];
      changeNote: string;
    }
  | {
      kind: typeof REVISION_ACTIONS.TASK;
      taskId: string;
      state: typeof TASK_STATES.CONFIRMED | typeof TASK_STATES.REOPENED;
      note: string;
    }
  | {
      kind: typeof REVISION_ACTIONS.TEMPLATE;
      title: string;
      feedback: string;
      tasks: Omit<FeedbackTask, "id">[];
    }
);
export type RevisionOutcome =
  | { ok: true; submissionId?: string }
  | { ok: false; error: (typeof REVISION_ERRORS)[keyof typeof REVISION_ERRORS] };
export type RevisionResult = { model: InstructorModel; outcome: RevisionOutcome };

export const REVISION_QUEUE_FILTERS = {
  ALL: "all",
  PENDING: "pending",
  REQUESTED: "requestedQueue",
  OVERDUE: "overdue",
  READY: "ready",
} as const;
