"use client";
import dynamic from "next/dynamic";
import { isVideoLessonsMocked } from "@/mocks/domains";

// Each mode loads only its own container: the sample store and the server share the lesson, not the data.
const MockAssignment = dynamic(() =>
  import("../VideoAssignmentPage").then((module) => module.VideoAssignmentPage),
);
const LiveAssignment = dynamic(() =>
  import("./LiveVideoAssignment").then((module) => module.LiveVideoAssignment),
);

export function VideoAssignmentSwitch({ assignmentId }: { assignmentId: string }) {
  const Screen = isVideoLessonsMocked() ? MockAssignment : LiveAssignment;
  return <Screen assignmentId={assignmentId} />;
}
