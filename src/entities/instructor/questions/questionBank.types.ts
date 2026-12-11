import type { InstructorScope } from "../model/instructor.types";
import type { BANK_ACTIONS, CONTENT_AREAS } from "./questionBank.constants";
export type OwnedQuestionBank = {
  id: string;
  ownerId: string;
  scope: InstructorScope;
  name: string;
  subject: string;
  revision: number;
  archived: boolean;
  writerIds: string[];
};
export type CreateQuestionBank = { name: string; subject: string };
export type ContentArea = (typeof CONTENT_AREAS)[keyof typeof CONTENT_AREAS];
export type BankCommand = { bankId: string; expectedRevision: number } & (
  { kind: typeof BANK_ACTIONS.RENAME; name: string; subject: string } | { kind: typeof BANK_ACTIONS.ARCHIVE }
);
