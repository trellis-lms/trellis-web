"use client";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { ReadPost } from "@/entities/classPosts/classPosts.types";
import { PostCard } from "@/features/learning/shared/classPosts/PostCard";
import { usePostMeta } from "@/features/learning/shared/classPosts/usePostMeta";

/** The heading of a class's posts on the student's class page, whatever is under it. */
export function StudentPostSection({ children }: { children: ReactNode }) {
  const t = useTranslations("classPosts");
  return (
    <section className="min-w-0 space-y-3" aria-labelledby="class-posts">
      <h2 id="class-posts" className="text-lg font-semibold">
        {t("title")}
      </h2>
      {children}
    </section>
  );
}

/** One page of what the teacher posted, read in place. */
export function StudentPostList({ posts }: { posts: readonly ReadPost[] }) {
  const t = useTranslations("classPosts"),
    metaOf = usePostMeta();
  if (!posts.length)
    return (
      <p className="rounded-card border border-border bg-surface p-5 text-sm text-fg-muted">
        {t("emptyStudent")}
      </p>
    );
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
      {posts.map((post) => (
        <li key={post.id}>
          <PostCard title={post.title} body={post.body} isPinned={post.isPinned} meta={metaOf(post)} />
        </li>
      ))}
    </ul>
  );
}
