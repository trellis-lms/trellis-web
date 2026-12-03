"use client";
import dynamic from "next/dynamic";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useOptionalInstructorPreview } from "./shared/InstructorPreviewProvider";
const PreviewPage = dynamic(
  () => import("./questions/InstructorQuestionBank").then((module) => module.InstructorQuestionBank),
  { loading: () => <Skeleton className="h-80 w-full rounded-card" /> },
);
const LegacyPage = dynamic(() =>
  import("./LegacyQuestionBankPage").then((module) => module.LegacyQuestionBankPage),
);
export function QuestionBankPage() {
  const preview = useOptionalInstructorPreview();
  return preview ? <PreviewPage /> : <LegacyPage />;
}
