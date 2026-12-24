import type { components } from "@/shared/api/generated/openapi";

type Schemas = components["schemas"];

/** A handed-in paper as the round's teacher reads and marks it. */
export type TeacherPaper = Schemas["PaperView"];
export type PaperSection = Schemas["PaperSectionView"];
export type PaperQuestion = Schemas["PaperQuestionView"];
export type PaperRef = Schemas["PaperRefView"];
export type PaperLeave = Schemas["PaperLeaveView"];
export type GradeEntry = Schemas["GradeEntryView"];
export type GradeHistory = Schemas["GradeHistoryView"];
export type GradeRequest = Schemas["GradeRequest"];
