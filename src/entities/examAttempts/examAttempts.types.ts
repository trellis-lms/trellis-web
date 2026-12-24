import type { components } from "@/shared/api/generated/openapi";

type Schemas = components["schemas"];

export type AttemptView = Schemas["AttemptView"];
export type AttemptSection = Schemas["AttemptSectionView"];
export type AttemptQuestion = Schemas["AttemptQuestionView"];
export type AttemptQuestionType = AttemptQuestion["type"];
export type AttemptState = AttemptView["state"];
export type HandInKind = NonNullable<AttemptView["handInKind"]>;
export type SavedAnswer = Schemas["SavedAnswerView"];
/** One answer as the server stores it: only the part of its question's type is set. */
export type AnswerResponse = Schemas["AnswerResponse"];
export type AnswerRequest = Schemas["AnswerRequest"];
export type AnswerResults = Schemas["AnswerResultsView"];
export type AnswerResult = Schemas["AnswerResultView"];
export type AttemptReceipt = Schemas["AttemptReceiptView"];
export type AttemptResult = Schemas["AttemptResultView"];
export type ResultSection = Schemas["ResultSectionView"];
export type ResultQuestion = Schemas["ResultQuestionView"];
export type LeaveRequest = Schemas["LeaveRequest"];
export type LeaveKind = NonNullable<LeaveRequest["kind"]>;
export type LeaveState = Schemas["LeaveStateView"];
