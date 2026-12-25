"use client";
import dynamic from "next/dynamic";
import { isVideoLessonsMocked } from "@/mocks/domains";

// Each mode loads only its own containers: the sample store and the server share the views, not the data.
const MockList = dynamic(() => import("../VideoLessonsPage").then((module) => module.VideoLessonsPage));
const LiveList = dynamic(() => import("./LiveLessonsPage").then((module) => module.LiveLessonsPage));
const MockNew = dynamic(() =>
  import("../create/NewVideoLessonPage").then((module) => module.NewVideoLessonPage),
);
const LiveNew = dynamic(() => import("./LiveNewLessonPage").then((module) => module.LiveNewLessonPage));
const MockDetail = dynamic(() =>
  import("../detail/VideoLessonDetail").then((module) => module.VideoLessonDetail),
);
const LiveDetail = dynamic(() => import("./LiveLessonDetail").then((module) => module.LiveLessonDetail));
const MockEditor = dynamic(() =>
  import("../editor/VideoLessonEditor").then((module) => module.VideoLessonEditor),
);
const LiveEditor = dynamic(() => import("./LiveLessonEditor").then((module) => module.LiveLessonEditor));

export function LessonsSwitch() {
  return isVideoLessonsMocked() ? <MockList /> : <LiveList />;
}

export function NewLessonSwitch() {
  return isVideoLessonsMocked() ? <MockNew /> : <LiveNew />;
}

export function LessonDetailSwitch(props: { lessonId: string; opensAssign: boolean }) {
  return isVideoLessonsMocked() ? <MockDetail {...props} /> : <LiveDetail {...props} />;
}

export function LessonEditorSwitch({ lessonId }: { lessonId: string }) {
  return isVideoLessonsMocked() ? <MockEditor lessonId={lessonId} /> : <LiveEditor lessonId={lessonId} />;
}
