"use client";
import dynamic from "next/dynamic";
import { isAssessmentMocked } from "@/mocks/domains";

// Each mode loads only its own screens: the sample store and the server screens share almost no code.
const Bank = isAssessmentMocked()
  ? dynamic(() => import("../QuestionBankPage").then((module) => module.QuestionBankPage))
  : dynamic(() => import("./LiveQuestionBankPage").then((module) => module.LiveQuestionBankPage));

const Creator = isAssessmentMocked()
  ? dynamic(() => import("../InstructorQuestionDetail").then((module) => module.InstructorNewQuestion))
  : dynamic(() => import("./LiveQuestionPage").then((module) => module.LiveNewQuestionPage));

const Detail = isAssessmentMocked()
  ? dynamic(() => import("../InstructorQuestionDetail").then((module) => module.InstructorQuestionDetail))
  : dynamic(() => import("./LiveQuestionPage").then((module) => module.LiveQuestionDetailPage));

export function QuestionBankSwitch() {
  return <Bank />;
}

export function NewQuestionSwitch() {
  return <Creator />;
}

export function QuestionDetailSwitch({ questionId }: { questionId: string }) {
  return <Detail questionId={questionId} />;
}
