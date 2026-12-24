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

const MockTake = dynamic(() => import("../AssignmentTakePage").then((module) => module.AssignmentTakePage));
const LiveTake = dynamic(() =>
  import("./attempt/LiveAssignmentTake").then((module) => module.LiveAssignmentTake),
);

/** The exam page: the sample runtime's paper, or the server's attempt that the start named. */
export function AssignmentTakeSwitch({ roundId, attemptId }: { roundId: string; attemptId?: string }) {
  return isRoundsMocked() ? (
    <MockTake roundId={roundId} />
  ) : (
    <LiveTake roundId={roundId} attemptId={attemptId} />
  );
}
