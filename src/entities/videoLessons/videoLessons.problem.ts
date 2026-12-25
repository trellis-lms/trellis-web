import { ApiError } from "@/shared/api/apiError";
import { VIDEO_LESSON_ERROR_CODES } from "./videoLessons.constants";

export type AlreadyGiven = { classNames: string[]; dueAt: string | undefined };

/** The classes that still have the lesson open, from the 409 that refuses to give it twice. */
export function alreadyGivenOf(error: unknown): AlreadyGiven | undefined {
  if (!ApiError.is(error, VIDEO_LESSON_ERROR_CODES.ALREADY_GIVEN)) return undefined;
  const { classNames, dueAt } = error.body as { classNames?: unknown; dueAt?: unknown };
  return {
    classNames: Array.isArray(classNames)
      ? classNames.filter((name): name is string => typeof name === "string")
      : [],
    dueAt: typeof dueAt === "string" ? dueAt : undefined,
  };
}
