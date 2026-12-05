import type { InstructorScope } from "../model/instructor.types";
export type OwnedQuestionBank = {
  id: string;
  ownerId: string;
  scope: InstructorScope;
  name: string;
  subject: string;
  revision: number;
};
export type CreateQuestionBank = { name: string; subject: string };
