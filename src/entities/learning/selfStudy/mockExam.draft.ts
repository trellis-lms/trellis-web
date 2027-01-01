import type { RuntimeResponse } from "@/entities/learning/assessment/assessmentRuntime.types";
import { MOCK_DRAFT_KEY_PREFIX } from "./mockExam.constants";

const isResponse = (value: unknown): value is RuntimeResponse =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as RuntimeResponse).revisionId === "string" &&
  Array.isArray((value as RuntimeResponse).selectedOptionIds) &&
  typeof (value as RuntimeResponse).text === "string";

/** Answers of an open exam that the server does not have yet, so a reload never loses them. */
export const mockDrafts = {
  read(examId: string): RuntimeResponse[] | null {
    try {
      const raw = window.localStorage.getItem(MOCK_DRAFT_KEY_PREFIX + examId);
      const value: unknown = raw ? JSON.parse(raw) : null;
      return Array.isArray(value) && value.every(isResponse) ? value : null;
    } catch {
      return null;
    }
  },
  write(examId: string, responses: readonly RuntimeResponse[]) {
    try {
      window.localStorage.setItem(MOCK_DRAFT_KEY_PREFIX + examId, JSON.stringify(responses));
    } catch {
      // Private mode or a full store: the server copy is still kept.
    }
  },
  clear(examId: string) {
    try {
      window.localStorage.removeItem(MOCK_DRAFT_KEY_PREFIX + examId);
    } catch {
      // Nothing stored then.
    }
  },
};
