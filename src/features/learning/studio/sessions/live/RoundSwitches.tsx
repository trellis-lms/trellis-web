"use client";
import dynamic from "next/dynamic";
import { SESSION_PANELS } from "@/entities/instructor/sessions/assessmentSession.constants";
import type { SessionSection } from "@/entities/instructor/sessions/assessmentSession.types";
import { isRoundsMocked } from "@/mocks/domains";

// Each mode loads only its own screens: the sample store and the server screens share almost no code.
const MockNew = dynamic(() => import("../NewSessionPage").then((module) => module.NewSessionPage));
const LiveNew = dynamic(() => import("./LiveAssignPage").then((module) => module.LiveAssignPage));
const MockRound = dynamic(() => import("../SessionWorkspace").then((module) => module.SessionWorkspace));
const LiveRound = dynamic(() => import("./LiveRoundPage").then((module) => module.LiveRoundPage));

export function AssignSwitch({ assessmentId, classId }: { assessmentId?: string; classId?: string }) {
  const Screen = isRoundsMocked() ? MockNew : LiveNew;
  return <Screen assessmentId={assessmentId} classId={classId} />;
}

export function RoundSwitch({ sessionId, section }: { sessionId: string; section: SessionSection }) {
  if (isRoundsMocked()) return <MockRound sessionId={sessionId} section={section} />;
  return <LiveRound roundId={sessionId} isSettings={section === SESSION_PANELS.SETTINGS} />;
}
