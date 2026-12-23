"use client";
import dynamic from "next/dynamic";
import { isClassesMocked } from "@/mocks/domains";

// Each mode loads only its own screens: the sample store and the server screens share almost no code.
const MockScreen = dynamic(() => import("../TeachingGroupsPage").then((module) => module.TeachingGroupsPage));
const LiveScreen = dynamic(() => import("./LiveClassesPage").then((module) => module.LiveClassesPage));

/** The teacher's classes, mocked or on the server; `cohortId` opens one class. */
export function ClassesScreenSwitch({ cohortId, opensEditor }: { cohortId?: string; opensEditor?: boolean }) {
  return isClassesMocked() ? (
    <MockScreen cohortId={cohortId} opensEditor={opensEditor} />
  ) : (
    <LiveScreen classId={cohortId} opensEditor={opensEditor} />
  );
}
