"use client";
import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import { isAssessmentMocked } from "@/mocks/domains";
import type { ExamTextBuilderPage } from "../examText/ExamTextBuilderPage";

// Each mode loads only its own builder: the two share almost no code.
const MockBuilder = dynamic(() =>
  import("../examText/ExamTextBuilderPage").then((module) => module.ExamTextBuilderPage),
);
const LiveBuilder = dynamic(() => import("./LiveExamBuilder").then((module) => module.LiveExamBuilder));

type Props = {
  /** Only read by the sample builder. */
  initialExam: ComponentProps<typeof ExamTextBuilderPage>["initialExam"];
  /** Questions picked in the bank; only read by the live builder. */
  questionIds: string[] | undefined;
};

export function ExamBuilderSwitch({ initialExam, questionIds }: Props) {
  return isAssessmentMocked() ? (
    <MockBuilder initialExam={initialExam} />
  ) : (
    <LiveBuilder questionIds={questionIds} />
  );
}
