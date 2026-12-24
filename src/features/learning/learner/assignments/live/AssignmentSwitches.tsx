"use client";
import dynamic from "next/dynamic";
import { isRoundsMocked } from "@/mocks/domains";

// Each mode loads only its own screens: the sample store and the server screens share no code.
const MockBoard = dynamic(() => import("../AssignmentsBoard").then((module) => module.AssignmentsBoard));
const LiveBoard = dynamic(() =>
  import("./LiveAssignmentsBoard").then((module) => module.LiveAssignmentsBoard),
);
const MockDetail = dynamic(() => import("../AssignmentDetail").then((module) => module.AssignmentDetail));
const LiveDetail = dynamic(() =>
  import("./LiveAssignmentDetail").then((module) => module.LiveAssignmentDetail),
);

export function AssignmentsSwitch() {
  return isRoundsMocked() ? <MockBoard /> : <LiveBoard />;
}

export function AssignmentDetailSwitch({ roundId, from }: { roundId: string; from?: string }) {
  const Screen = isRoundsMocked() ? MockDetail : LiveDetail;
  return <Screen roundId={roundId} from={from} />;
}
