import type { components } from "@/shared/api/generated/openapi";

type Schemas = components["schemas"];

export type LessonContentDto = Schemas["LessonContentView"];
export type LessonContentBody = Schemas["LessonContentRequest"];
export type VideoLessonDto = Schemas["VideoLessonView"];
export type VideoLessonCardDto = Schemas["VideoLessonCardView"];
export type VideoLessonPageDto = Schemas["VideoLessonPage"];
export type VideoLessonTotalsDto = Schemas["VideoLessonTotalsView"];
export type LessonDraftDto = Schemas["LessonDraftView"];
export type VideoAssignmentDto = Schemas["VideoAssignmentView"];
export type ClassCardFiguresDto = Schemas["ClassCardFiguresView"];
export type VideoAssignmentDetailDto = Schemas["VideoAssignmentDetailView"];
export type RosterStudentDto = Schemas["RosterStudentView"];
export type RosterStudentPageDto = Schemas["AssignmentStudentPage"];
export type RosterCountsDto = Schemas["RosterCountsView"];
export type VideoAssignmentPageDto = Schemas["VideoAssignmentPage"];
/** What the students of an assignment can be searched and filtered by. */
export type RosterQuery = { q?: string | undefined; status?: WireRosterStatus | undefined };
export type AssignmentStudentDto = Schemas["AssignmentStudentView"];
export type SentenceProgressDto = Schemas["SentenceProgressView"];
export type AssignVideoLessonBody = Schemas["AssignVideoLessonRequest"];
export type ChangeDueBody = Schemas["ChangeVideoAssignmentDueRequest"];
export type RemindBody = Schemas["RemindVideoAssignmentRequest"];
export type ReminderDto = Schemas["CreatedAssignmentReminderView"];
export type MyVideoAssignmentDto = Schemas["MyVideoAssignmentView"];
export type MyLessonProgressDto = Schemas["MyLessonProgressView"];
export type LessonAnswerDto = Schemas["LessonAnswerView"];
export type LessonAnswerBody = Schemas["AnswerLessonSentenceRequest"];

export type WireStep = VideoAssignmentDto["steps"][number];
export type WireLessonStatus = VideoLessonCardDto["status"];
export type WireRosterStatus = RosterStudentDto["status"];
export type WireQuizState = NonNullable<RosterStudentDto["quiz"]>;

export type VideoLessonQuery = {
  q?: string | undefined;
  status?: WireLessonStatus | "OVERDUE" | undefined;
  language?: string | undefined;
  sort?: "UPDATED" | "DUE" | "TITLE" | undefined;
};
