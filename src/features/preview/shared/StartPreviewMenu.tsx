"use client";

import { useTranslations } from "next-intl";
import { PREVIEW_ERROR_MESSAGES } from "@/entities/preview/preview.constants";
import { getApiErrorMessage } from "@/shared/api/errors";
import { Eye, MoreHorizontal } from "@/ui/icons/lucide";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { useStartPreviewAction } from "./useStartPreviewAction";

const MENU_ALIGNMENT = "end";

/** The "more" menu of a course row, holding "Preview as learner". Renders nothing unless allowed. */
export function StartPreviewMenu({ courseCode }: { courseCode: string }) {
  const t = useTranslations("preview");
  const tAll = useTranslations();
  const { canPreview, start, error } = useStartPreviewAction(courseCode);
  if (!canPreview) return null;
  return (
    <div className="flex flex-col items-end gap-1">
      <DropdownMenu
        presentation="adaptive"
        alignment={MENU_ALIGNMENT}
        hasChevron={false}
        renderTrigger={(props) => (
          <IconButton
            {...props}
            label={t("menu")}
            tooltip={t("menu")}
            variant="ghost"
            icon={<Icon icon={MoreHorizontal} size="sm" />}
          />
        )}
        items={[{ label: t("start"), icon: Eye, onClick: start }]}
      />
      {error ? (
        <p role="alert" className="text-xs text-danger">
          {getApiErrorMessage(error, tAll, { codeMessages: PREVIEW_ERROR_MESSAGES })}
        </p>
      ) : null}
    </div>
  );
}
