import type { components } from "@/shared/api/generated/openapi";

type Schemas = components["schemas"];

export type RoundView = Schemas["RoundView"];
export type RoundListItem = Schemas["RoundListItemView"];
export type RoundPage = Schemas["RoundPage"];
export type RoundSettings = Schemas["RoundSettingsView"];
export type RoundSettingsRequest = Schemas["RoundSettingsRequest"];
export type RoundState = RoundView["state"];
export type RoundMode = RoundSettings["mode"];
export type RoundAudience = RoundSettings["audience"];
export type RoundLatePolicy = RoundSettings["latePolicy"];
export type RoundReleaseRules = Schemas["RoundReleaseRules"];
export type ReleaseRule = NonNullable<RoundReleaseRules["score"]>;
export type ReleaseChannel = keyof RoundReleaseRules;
export type RoundParticipant = Schemas["RoundParticipantView"];
export type PaperStatus = NonNullable<RoundParticipant["paperStatus"]>;
export type RoundParticipants = Schemas["RoundParticipantsView"];
/** One student's newest paper and the grade on the teacher's screen, as a release names them. */
export type ReleaseChoice = { studentId: string; attemptId: string; gradeNumber: number };
export type RoundReminder = Schemas["RoundReminderView"];
export type AssignmentItem = Schemas["AssignmentItem"];
export type AssignmentStatus = AssignmentItem["status"];
export type AssignmentList = Schemas["AssignmentList"];
export type ExamAssignment = Schemas["ExamAssignmentDetail"];

export type RoundListParams = {
  state?: RoundState;
  classId?: string;
  questionSetId?: string;
  q?: string;
};
