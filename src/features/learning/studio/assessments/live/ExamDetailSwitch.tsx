"use client";
import dynamic from "next/dynamic";
import { isAssessmentMocked } from "@/mocks/domains";

// Each mode loads only its own screen: the sample store and the server screens share almost no code.
const Screen = isAssessmentMocked()
  ? dynamic(() => import("../detail/ExamDetailPage").then((module) => module.ExamDetailPage))
  : dynamic(() => import("./LiveExamDetailPage").then((module) => module.LiveExamDetailPage));

export function ExamDetailSwitch({ examId }: { examId: string }) {
  return <Screen examId={examId} />;
}
