import type { components } from "@/shared/api/generated/openapi";

type Schemas = components["schemas"];

export type TeacherHome = Schemas["TeacherHomeView"];
export type LearnerHome = Schemas["LearnerHomeView"];
export type TeacherHomeRound = Schemas["HomeRound"];
export type TeacherHomeLesson = Schemas["HomeLesson"];
export type TeacherHomeClass = Schemas["TeacherClass"];
export type LearnerHomeClass = Schemas["LearnerClass"];
export type LearnerHomeResult = Schemas["HomeResult"];
export type LearnerHomeReview = Schemas["HomeReview"];
export type LearnerHomeStreak = Schemas["HomeStreak"];
export type LearnerHomeVideo = Schemas["HomeVideo"];
export type LearnerHomeVideos = Schemas["HomeVideos"];
export type LearnerHomeStudyTime = Schemas["HomeStudyTime"];

/** One block of a home: the server reads each on its own, so one can be missing while the rest show. */
export type HomeBlock<T> = { available: boolean; data?: T };
