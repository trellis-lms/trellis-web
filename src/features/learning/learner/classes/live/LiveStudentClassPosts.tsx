"use client";
import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { CLASS_POST_ERROR_MESSAGES } from "@/entities/classPosts/classPosts.constants";
import { toReadPost } from "@/entities/classPosts/classPosts.mappers";
import { useMyClassPosts } from "@/entities/classPosts/classPosts.queries";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { CursorPager } from "@/shared/pagination/CursorPager";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { StudentPostList, StudentPostSection } from "../posts/StudentPostList";

const LIST_HEIGHT = 160;

/** What the teacher posted in one of the student's classes. */
export function LiveStudentClassPosts({ classId }: { classId: string }) {
  const t = useTranslations("classPosts"),
    tRoot = useTranslations();
  const posts = useMyClassPosts(classId),
    pager = useCursorPages(posts);
  return (
    <StudentPostSection>
      {posts.isPending ? (
        <div role="status" aria-label={t("loading")}>
          <Skeleton height={LIST_HEIGHT} />
        </div>
      ) : posts.isError && !posts.data ? (
        <ErrorState
          title={t("loadFailed")}
          description={getApiErrorMessage(posts.error, tRoot, { codeMessages: CLASS_POST_ERROR_MESSAGES })}
          retryLabel={t("retry")}
          onRetry={() => void posts.refetch()}
        />
      ) : (
        <>
          <StudentPostList posts={(pager.items ?? []).map(toReadPost)} />
          <CursorPager pager={pager} />
        </>
      )}
    </StudentPostSection>
  );
}
