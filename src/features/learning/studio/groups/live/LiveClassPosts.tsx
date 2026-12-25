"use client";
import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useClasses } from "@/entities/classes/classes.queries";
import type { ClassView } from "@/entities/classes/classes.types";
import { classPostsApi } from "@/entities/classPosts/classPosts.api";
import { CLASS_POST_ERROR_MESSAGES } from "@/entities/classPosts/classPosts.constants";
import { toClassPost } from "@/entities/classPosts/classPosts.mappers";
import { useClassPosts, useInvalidateClassPosts } from "@/entities/classPosts/classPosts.queries";
import type { ClassPostDto } from "@/entities/classPosts/classPosts.types";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useAllPages } from "@/shared/hooks/useAllPages";
import { isOutcomeUnknown, useAttemptKey } from "@/shared/hooks/useAttemptKey";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { CursorPager } from "@/shared/pagination/CursorPager";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { ClassPicker, type ClassPickerProps } from "../posts/ClassPicker";
import { ClassPostsSection } from "../posts/ClassPostsSection";
import type { PostActions, PostOutcome } from "../posts/classPosts.types";

const LIST_HEIGHT = 160;

/** The posts of one class on the server. */
export function LiveClassPosts({ teachingClass }: { teachingClass: ClassView }) {
  const t = useTranslations("classPosts"),
    tRoot = useTranslations();
  const posts = useClassPosts(teachingClass.id),
    invalidate = useInvalidateClassPosts(),
    attempt = useAttemptKey(`class-post:create:${teachingClass.id}`);
  const pager = useCursorPages(posts);
  const errorText = (error: unknown) =>
    getApiErrorMessage(error, tRoot, { codeMessages: CLASS_POST_ERROR_MESSAGES });

  async function run(write: () => Promise<ClassPostDto | undefined>): Promise<PostOutcome> {
    try {
      const saved = await write();
      return { ok: true, post: saved && toClassPost(saved) };
    } catch (error) {
      return { ok: false, reason: errorText(error) };
    } finally {
      // A refusal is read again too: it often means the list on screen is old.
      void invalidate();
    }
  }
  const actions: PostActions = {
    create: (text, classIds, publish) =>
      run(async () => {
        try {
          const created = await classPostsApi.create(
            { ...text, classIds: [...classIds], publish },
            attempt.current(),
          );
          attempt.settle(true);
          return created.find((post) => post.classId === teachingClass.id);
        } catch (error) {
          attempt.settle(!isOutcomeUnknown(error));
          throw error;
        }
      }),
    edit: ({ id, version }, text) => run(() => classPostsApi.edit(id, version, text)),
    publish: ({ id, version }) => run(() => classPostsApi.publish(id, version)),
    setPinned: ({ id, version }, isPinned) =>
      run(() => (isPinned ? classPostsApi.pin(id, version) : classPostsApi.unpin(id, version))),
    remove: ({ id, version }) => run(() => classPostsApi.remove(id, version)),
  };

  return (
    <ClassPostsSection
      classId={teachingClass.id}
      isReadOnly={teachingClass.archived ?? false}
      actions={actions}
      renderPicker={(props) => <LiveClassPicker {...props} />}
    >
      {(renderPosts) =>
        posts.isPending ? (
          <div role="status" aria-label={t("loading")}>
            <Skeleton height={LIST_HEIGHT} />
          </div>
        ) : posts.isError && !posts.data ? (
          <ErrorState
            title={t("loadFailed")}
            description={errorText(posts.error)}
            retryLabel={t("retry")}
            onRetry={() => void posts.refetch()}
          />
        ) : (
          <>
            {renderPosts((pager.items ?? []).map(toClassPost))}
            <CursorPager pager={pager} />
          </>
        )
      }
    </ClassPostsSection>
  );
}

/** Reads the teacher's classes only once the form is open. */
function LiveClassPicker(props: ClassPickerProps) {
  const tRoot = useTranslations();
  const classes = useClasses({ archived: false });
  useAllPages(classes);
  if (classes.isError)
    return (
      <p role="alert" className="text-sm text-danger">
        {getApiErrorMessage(classes.error, tRoot)}
      </p>
    );
  return (
    <ClassPicker
      classes={classes.data?.pages
        .flatMap((page) => page.items)
        .map(({ id, name, studentCount }) => ({ id, name, students: studentCount ?? 0 }))}
      {...props}
    />
  );
}
