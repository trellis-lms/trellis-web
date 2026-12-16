"use client";

import { useTranslations } from "next-intl";
import { PREVIEW_ERROR_MESSAGES } from "@/entities/preview/preview.constants";
import { getApiErrorMessage } from "@/shared/api/errors";
import { Eye } from "@/ui/icons/lucide";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { useStartPreviewAction } from "./useStartPreviewAction";

/** "Preview as learner" button for a course header. Renders nothing unless the caller may preview. */
export function StartPreviewAction({ courseCode }: { courseCode: string }) {
  const t = useTranslations("preview");
  const tAll = useTranslations();
  const { canPreview, start, isStarting, error } = useStartPreviewAction(courseCode);
  if (!canPreview) return null;
  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        variant="secondary"
        size="sm"
        icon={<Icon icon={Eye} size="sm" />}
        isLoading={isStarting}
        onClick={start}
        label={t("start")}
      />
      {error ? (
        <p role="alert" className="text-xs text-danger">
          {getApiErrorMessage(error, tAll, { codeMessages: PREVIEW_ERROR_MESSAGES })}
        </p>
      ) : null}
    </div>
  );
}
