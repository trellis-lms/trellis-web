import { readInstructorSnapshot } from "@/entities/instructor/model/instructorPreviewStorage";
import { HOME_PATHS } from "@/entities/learning/home/home.api";
import { HTTP_METHODS } from "@/shared/constants/http";
import { guard } from "./guard";
import { mockLearnerHome } from "./homeLearner.data";
import { mockTeacherHome } from "./homeTeacher.data";
import { json, type MockRoute } from "./router";

/**
 * Only the session is checked: the sample accounts carry none of the assessment permissions.
 * Read on every request: the sample store saves itself after each change the screens make.
 */
export const homeRoutes: MockRoute[] = [
  {
    method: HTTP_METHODS.GET,
    pattern: HOME_PATHS.TEACHER,
    handler: ({ request, path }) => {
      const auth = guard(request, path);
      if ("error" in auth) return auth.error;
      return json(mockTeacherHome(readInstructorSnapshot(), auth.user));
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: HOME_PATHS.LEARNER,
    handler: ({ request, path }) => {
      const auth = guard(request, path);
      if ("error" in auth) return auth.error;
      return json(mockLearnerHome(readInstructorSnapshot(), auth.user));
    },
  },
];
