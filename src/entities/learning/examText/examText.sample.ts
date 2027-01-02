import type { components } from "@/shared/api/generated/openapi";

/** Marking is the server's, so the sample takes whatever was chosen as the right answer. */
export const sampleQuestionCheck =
  () =>
  ({ choiceIds = [], typed }: components["schemas"]["PracticeCheckRequest"]) =>
    Promise.resolve<components["schemas"]["PracticeCheckView"]>({
      mark: "CORRECT",
      correctChoiceIds: choiceIds,
      ...(typed === undefined ? {} : { answer: typed }),
    });
