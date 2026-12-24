"use client";
import dynamic from "next/dynamic";
import { isRoundsMocked } from "@/mocks/domains";

// Each mode loads only its own screens: the sample store and the server screens share no data code.
const MockList = dynamic(() => import("./ResultsPage").then((module) => module.ResultsPage));
const LiveList = dynamic(() => import("./live/LiveResultsPage").then((module) => module.LiveResultsPage));
const MockDetail = dynamic(() => import("./ResultDetail").then((module) => module.ResultDetail));
const LiveDetail = dynamic(() => import("./live/LiveResultDetail").then((module) => module.LiveResultDetail));

export function ResultsSwitch() {
  return isRoundsMocked() ? <MockList /> : <LiveList />;
}

export function ResultDetailSwitch({ attemptId, from }: { attemptId: string; from?: string | undefined }) {
  const Screen = isRoundsMocked() ? MockDetail : LiveDetail;
  return <Screen attemptId={attemptId} from={from} />;
}
