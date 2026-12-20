"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Icon } from "@astryxdesign/core/Icon";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { INSTRUCTOR_CAPABILITIES as C } from "@/entities/instructor/model/instructor.constants";
import { scorePoints } from "@/entities/learning/assessment/scoring";
import { Eye, EyeOff } from "@/ui/icons/lucide";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { ExamPaperQuestions } from "./ExamPaperQuestions";

const DIALOG_WIDTH = 840;
const DIALOG_MAX_HEIGHT = "88dvh";

/**
 * The paper read in place, opened from a round: what its students received, with the key and,
 * on demand, every explanation.
 */
export function ExamPaperDialog({
  title,
  questionRevisionIds,
  pointUnits,
  onClose,
}: {
  title: string;
  questionRevisionIds: readonly string[];
  pointUnits: Readonly<Record<string, number>>;
  onClose: () => void;
}) {
  const t = useTranslations("instructor.exams.paper");
  const preview = useInstructorPreview();
  const showKey = instructorCan(preview.persona, C.ANSWER_READ);
  const [allExplained, setAllExplained] = useState(false);
  const total = questionRevisionIds.reduce((sum, id) => sum + (pointUnits[id] ?? 0), 0);

  return (
    <Dialog
      isOpen
      onOpenChange={(open) => (open ? undefined : onClose())}
      width={DIALOG_WIDTH}
      maxHeight={DIALOG_MAX_HEIGHT}
    >
      <DialogHeader
        title={title}
        subtitle={t("summary", { count: questionRevisionIds.length, points: scorePoints(total) })}
        onOpenChange={(open) => (open ? undefined : onClose())}
        endContent={
          <span className="flex items-center gap-2">
            {showKey ? (
              <Button
                size="sm"
                variant="secondary"
                icon={<Icon icon={allExplained ? EyeOff : Eye} size="sm" />}
                label={t(allExplained ? "hideAllExplanations" : "showAllExplanations")}
                onClick={() => setAllExplained(!allExplained)}
              />
            ) : null}
          </span>
        }
      />
      <ExamPaperQuestions
        key={String(allExplained)}
        questionRevisionIds={questionRevisionIds}
        pointUnits={pointUnits}
        allExplained={allExplained}
        className="px-6"
      />
    </Dialog>
  );
}
