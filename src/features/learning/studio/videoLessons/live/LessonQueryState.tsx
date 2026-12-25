"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { ApiError } from "@/shared/api/apiError";
import { HTTP_STATUS } from "@/shared/constants/http";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { useLessonErrorText } from "./useLessonErrorText";

const HEADER_HEIGHT = 180;
const BODY_HEIGHT = 320;

type Props = { error: unknown; onRetry: () => void };

/** What stands in for a lesson that is loading, gone, or could not be read. */
export function LessonQueryState({ error, onRetry }: Props) {
  const t = useTranslations("videoLessons.live"),
    tDetail = useTranslations("videoLessons.detail"),
    errorText = useLessonErrorText();
  if (!error)
    return (
      <div role="status" aria-label={t("loading")} className="flex flex-col gap-4">
        <Skeleton height={HEADER_HEIGHT} />
        <Skeleton height={BODY_HEIGHT} />
      </div>
    );
  if (ApiError.is(error) && error.status === HTTP_STATUS.NOT_FOUND)
    return (
      <EmptyState
        title={tDetail("notFoundTitle")}
        description={tDetail("notFoundNote")}
        actions={
          <Button variant="secondary" label={tDetail("toList")} href={STUDIO_ROUTES.studioVideoLessons} />
        }
      />
    );
  return (
    <ErrorState
      title={t("loadFailed")}
      description={errorText(error)}
      retryLabel={t("retry")}
      onRetry={onRetry}
    />
  );
}
