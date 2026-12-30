import { get, post } from "@/shared/api/http";
import type { components } from "@/shared/api/generated/openapi";
import { MY_TEACHING_PATH } from "./teaching.constants";

type MyTeaching = components["schemas"]["MyTeachingView"];

export const teachingApi = {
  mine: (signal?: AbortSignal) => get<MyTeaching>(MY_TEACHING_PATH, { signal }),
  start: () => post<MyTeaching>(MY_TEACHING_PATH, {}),
};
