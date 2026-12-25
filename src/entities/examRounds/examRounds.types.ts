import type { components, operations } from "@/shared/api/generated/openapi";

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
export type RoundParticipantPage = Schemas["RoundParticipantPage"];
export type RoundParticipantCounts = Schemas["RoundParticipantCountsView"];
export type RoundParticipantParams = {
  q?: string;
  classId?: string;
  entry?: RoundParticipant["entry"];
  status?: RoundParticipant["status"];
  /** Any of these; none means every paper and people without one. */
  paperStatus?: readonly PaperStatus[];
};
/** Who sits in a seat of a round: exactly one of an account and a guest without one. */
export type Seat = { studentId?: string | undefined; guestId?: string | undefined };
/** A seat's newest paper and the grade on the teacher's screen, as a release names them. */
export type ReleaseChoice = Seat & { attemptId: string; gradeNumber: number };
export type RoundReminder = Schemas["RoundReminderView"];
export type AssignmentItem = Schemas["AssignmentItem"];
export type AssignmentStatus = AssignmentItem["status"];
export type AssignmentPage = Schemas["AssignmentPage"];
export type AssignmentCounts = Schemas["AssignmentCounts"];
export type AssignmentGroup = NonNullable<
  NonNullable<operations["listMyAssignments"]["parameters"]["query"]>["group"]
>;
export type MyResultPage = Schemas["MyResultPage"];
export type MyResult = Schemas["MyResultView"];
export type MyResultCounts = Schemas["MyResultCountsView"];
export type ExamAssignment = Schemas["ExamAssignmentDetail"];

export type RoundListParams = {
  state?: RoundState;
  classId?: string;
  questionSetId?: string;
  q?: string;
};
