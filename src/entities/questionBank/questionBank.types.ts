import type { components } from "@/shared/api/generated/openapi";

type Schemas = components["schemas"];

export type BankView = Schemas["QuestionBankView"];
export type QuestionView = Schemas["QuestionView"];
export type QuestionListItem = Schemas["QuestionListItemView"];
export type QuestionPage = Schemas["QuestionPage"];
export type QuestionRequest = Schemas["QuestionRequest"];
export type QuestionType = QuestionRequest["type"];
export type QuestionDifficultyCode = NonNullable<QuestionRequest["difficulty"]>;
export type QuestionRevisionItem = Schemas["QuestionRevisionListItemView"];
export type ExamView = Schemas["QuestionSetView"];
export type ExamListItem = Schemas["QuestionSetListItemView"];
export type ExamPage = Schemas["QuestionSetPage"];
export type ExamRevisionItem = Schemas["QuestionSetRevisionListItemView"];
export type ExamRequest = Schemas["QuestionSetRequest"];
export type ExamRequestItem = ExamRequest["sections"][number]["items"][number];

export type BankContent = { name: string; subject: string };

export type QuestionListParams = {
  first: number;
  bankId?: string;
  q?: string;
  type?: QuestionType;
  difficulty?: QuestionDifficultyCode;
  subject?: string;
  topic?: string;
};
