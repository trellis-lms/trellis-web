"use client";
import dynamic from "next/dynamic";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useOptionalInstructorPreview } from "../shared/preview/InstructorPreviewContext";
const PreviewPage = dynamic(
  () =>
    import("@/features/learning/shared/content/QuestionBankWorkspace").then(
      (module) => module.QuestionBankWorkspace,
    ),
  { loading: () => <Skeleton className="h-80 w-full rounded-card" /> },
);
const LegacyPage = dynamic(() =>
  import("./LegacyQuestionBankPage").then((module) => module.LegacyQuestionBankPage),
);
export function QuestionBankPage() {
  const preview = useOptionalInstructorPreview();
  return preview ? <PreviewPage /> : <LegacyPage />;
}
