"use client";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { examLinkView } from "@/entities/learning/assessment/examLink.selectors";
import { ExamTakingPage } from "@/features/learning/shared/assessment/ExamTakingPage";
import { EXAM_LINK_ROUTES } from "@/shared/constants/routes/examLink.routes";
import { ExamLinkNotFound } from "./ExamLinkBody";

/** The exam page of a link round; handing in returns to the link's summary. */
export function ExamLinkTake({ code, model, now }: { code: string; model: InstructorModel; now: string }) {
  const view = examLinkView(model, code, now);
  if (!view) return <ExamLinkNotFound />;
  return <ExamTakingPage roundId={view.sessionId} backHref={EXAM_LINK_ROUTES.exam(code)} />;
}
