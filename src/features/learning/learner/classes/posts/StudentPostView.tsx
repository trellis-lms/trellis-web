"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import type { ReadPost } from "@/entities/classPosts/classPosts.types";
import { PostText } from "@/features/learning/shared/classPosts/PostText";
import { usePostMeta } from "@/features/learning/shared/classPosts/usePostMeta";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { TrailName } from "@/shared/navigation/TrailName";
import { ArrowLeft } from "@/ui/icons/lucide";

/** One post on its own page, where the bell leads. */
export function StudentPostView({ post }: { post: ReadPost }) {
  const metaOf = usePostMeta();
  return (
    <article className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-4">
      <TrailName name={post.title} />
      <span className="-ml-2 self-start">
        <Button
          size="sm"
          variant="ghost"
          icon={<Icon icon={ArrowLeft} size="sm" />}
          label={post.className}
          href={LEARNING_ROUTES.classDetail(post.classId)}
        />
      </span>
      <div className="flex min-w-0 flex-col gap-5 rounded-card border border-border bg-surface p-5 sm:p-7">
        <header className="min-w-0 space-y-1">
          <h1 className="text-2xl font-semibold break-words">{post.title}</h1>
          <p className="text-sm text-fg-muted">{metaOf(post)}</p>
        </header>
        <PostText text={post.body} className="text-base" />
      </div>
    </article>
  );
}

/** The post was deleted, or the reader is no longer in its class: the two are told apart nowhere. */
export function StudentPostMissing() {
  const t = useTranslations("classPosts.missing");
  return (
    <EmptyState
      title={t("title")}
      description={t("note")}
      actions={<Button variant="secondary" label={t("action")} href={LEARNING_ROUTES.myClasses} />}
    />
  );
}
