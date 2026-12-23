"use client";
import dynamic from "next/dynamic";
import { isClassesMocked } from "@/mocks/domains";

// Each mode loads only its own screens: the sample store and the server screens share almost no code.
const MockList = dynamic(() => import("../StudentClassesPage").then((module) => module.StudentClassesPage));
const LiveList = dynamic(() =>
  import("./LiveStudentClassesPage").then((module) => module.LiveStudentClassesPage),
);
const MockDetail = dynamic(() => import("../StudentClassDetail").then((module) => module.StudentClassDetail));
const LiveDetail = dynamic(() =>
  import("./LiveStudentClassDetail").then((module) => module.LiveStudentClassDetail),
);

export function StudentClassesSwitch() {
  return isClassesMocked() ? <MockList /> : <LiveList />;
}

export function StudentClassDetailSwitch({ classId, from }: { classId: string; from?: string | undefined }) {
  return isClassesMocked() ? (
    <MockDetail classId={classId} from={from} />
  ) : (
    <LiveDetail classId={classId} from={from} />
  );
}
