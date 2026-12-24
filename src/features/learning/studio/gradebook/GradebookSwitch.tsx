"use client";
import dynamic from "next/dynamic";
import { isRoundsMocked } from "@/mocks/domains";

// Each mode loads only its own screen: the sample store and the server share no data code.
const MockGradebook = dynamic(() => import("./GradebookPage").then((module) => module.GradebookPage));
const LiveGradebook = dynamic(() =>
  import("./live/LiveGradebookPage").then((module) => module.LiveGradebookPage),
);

export function GradebookSwitch() {
  return isRoundsMocked() ? <MockGradebook /> : <LiveGradebook />;
}
