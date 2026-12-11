export type QuestionFamily = {
  id: string;
  ownerId: string;
  bankId: string;
  revision: number;
  name: string;
  revisionIds: string[];
};
export type QuestionFamilyCommand = {
  familyId: string | null;
  expectedRevision: number;
  bankId: string;
  name: string;
  revisionIds: string[];
  confirmed: boolean;
};
