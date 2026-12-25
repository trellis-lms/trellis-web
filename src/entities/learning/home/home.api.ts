import { get } from "@/shared/api/http";
import type { LearnerHome, TeacherHome } from "./home.types";

export const HOME_PATHS = {
  TEACHER: "/api/home/teacher",
  LEARNER: "/api/home/learner",
} as const;

export const homeApi = {
  teacher: (signal?: AbortSignal) => get<TeacherHome>(HOME_PATHS.TEACHER, { signal }),
  learner: (signal?: AbortSignal) => get<LearnerHome>(HOME_PATHS.LEARNER, { signal }),
};
