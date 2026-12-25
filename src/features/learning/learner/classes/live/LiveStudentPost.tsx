"use client";
import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { CLASS_POST_ERROR_MESSAGES } from "@/entities/classPosts/classPosts.constants";
import { toReadPost } from "@/entities/classPosts/classPosts.mappers";
import { useMyClassPost } from "@/entities/classPosts/classPosts.queries";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { HTTP_STATUS } from "@/shared/constants/http";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { StudentPostMissing, StudentPostView } from "../posts/StudentPostView";

const POST_HEIGHT = 280;

/** One post of a class the student is in, read from the server. */
export function LiveStudentPost({ postId }: { postId: string }) {
  const t = useTranslations("classPosts"),
    tRoot = useTranslations();
  const post = useMyClassPost(postId);
  if (post.data) return <StudentPostView post={toReadPost(post.data)} />;
  if (post.isPending)
    return (
      <div role="status" aria-label={t("loading")}>
        <Skeleton height={POST_HEIGHT} />
      </div>
    );
  if (ApiError.is(post.error) && post.error.status === HTTP_STATUS.NOT_FOUND) return <StudentPostMissing />;
  return (
    <ErrorState
      title={t("loadFailed")}
      description={getApiErrorMessage(post.error, tRoot, { codeMessages: CLASS_POST_ERROR_MESSAGES })}
      retryLabel={t("retry")}
      onRetry={() => void post.refetch()}
    />
  );
}
