import type { components } from "@/shared/api/generated/openapi";

type Schemas = components["schemas"];
export type MockExam = Schemas["MockExamView"];
export type MockExamQuestion = Schemas["MockQuestionView"];
export type MockExamAnswer = Schemas["MockAnswerView"];
export type MockExamListItem = Schemas["MockExamListItemView"];
export type MockExamPage = Schemas["MockExamPageView"];
export type StartMockExamBody = Schemas["StartMockExamRequest"];
export type MockAnswersBody = Schemas["MockAnswersRequest"];
export type MockMark = NonNullable<MockExamQuestion["mark"]>;

/** What the start screen asks for; the client id is added when it is sent. */
export type MockExamSettings = Omit<StartMockExamBody, "clientAttemptId">;
