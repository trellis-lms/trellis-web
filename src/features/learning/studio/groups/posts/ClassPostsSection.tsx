"use client";
import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { POST_STATES } from "@/entities/classPosts/classPosts.constants";
import type { ClassPost, PostText } from "@/entities/classPosts/classPosts.types";
import { PostCard } from "@/features/learning/shared/classPosts/PostCard";
import { usePostMeta } from "@/features/learning/shared/classPosts/usePostMeta";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { MoreHorizontal, PenLine, Pin, PinOff, Trash2 } from "@/ui/icons/lucide";
import type { ClassPickerProps } from "./ClassPicker";
import type { PostActions } from "./classPosts.types";
import { LoadingRegion } from "@/shared/loading/LoadingRegion";
import { BlockSkeleton } from "@/ui/loading/SkeletonBlocks";

// Most visits to a class only read, so the form loads when it is opened.
const PostComposer = dynamic(() => import("./PostComposer").then((module) => module.PostComposer), {
  loading: () => (
    <LoadingRegion>
      <BlockSkeleton className="h-40" />
    </LoadingRegion>
  ),
});

const MENU_ALIGNMENT = "end";
const NEW_POST = "new";

type Props = {
  classId: string;
  /** An archived class keeps its posts but takes no change. */
  isReadOnly: boolean;
  actions: PostActions;
  renderPicker: (props: ClassPickerProps) => ReactNode;
  /** Puts one page of posts on screen: paging and loading belong to where the posts come from. */
  children: (renderPosts: (posts: readonly ClassPost[]) => ReactNode) => ReactNode;
};

/** The posts of one class for its teacher: write, edit, pin and delete. */
export function ClassPostsSection({ classId, isReadOnly, actions, renderPicker, children }: Props) {
  const t = useTranslations("classPosts"),
    metaOf = usePostMeta(),
    showToast = useAppToast();
  const [composing, setComposing] = useState<ClassPost | typeof NEW_POST | null>(null),
    [removing, setRemoving] = useState<ClassPost | null>(null),
    [isRemoving, setRemovingBusy] = useState(false);
  const editing = composing === NEW_POST ? undefined : (composing ?? undefined);

  async function save(text: PostText, classIds: readonly string[], publish: boolean) {
    if (!editing) {
      const created = await actions.create(text, classIds, publish);
      if (!created.ok) return created.reason;
    } else {
      const saved = await actions.edit(editing, text);
      if (!saved.ok) return saved.reason;
      if (publish && editing.state === POST_STATES.DRAFT) {
        const current = saved.post ?? editing;
        // Publishing may still be refused: the next try starts from what was just saved.
        setComposing(current);
        const published = await actions.publish(current);
        if (!published.ok) return published.reason;
      }
    }
    const isStillDraft = !publish && editing?.state !== POST_STATES.PUBLISHED;
    showToast({ body: t(publish ? "done.published" : isStillDraft ? "done.draft" : "done.saved") });
    return null;
  }

  async function togglePin(post: ClassPost) {
    const outcome = await actions.setPinned(post, !post.isPinned);
    if (outcome.ok) showToast({ body: t(post.isPinned ? "done.unpinned" : "done.pinned") });
    else showToast({ body: outcome.reason, tone: TOAST_TONES.ERROR });
  }

  async function remove(post: ClassPost) {
    setRemovingBusy(true);
    const outcome = await actions.remove(post);
    setRemovingBusy(false);
    setRemoving(null);
    if (outcome.ok) showToast({ body: t("done.deleted") });
    else showToast({ body: outcome.reason, tone: TOAST_TONES.ERROR });
  }

  const menuOf = (post: ClassPost) => (
    <DropdownMenu
      hasChevron={false}
      alignment={MENU_ALIGNMENT}
      renderTrigger={(props) => (
        <IconButton
          {...props}
          variant="ghost"
          size="sm"
          label={t("menu", { title: post.title })}
          icon={<Icon icon={MoreHorizontal} size="sm" />}
        />
      )}
      items={[
        { label: t("edit"), icon: PenLine, onClick: () => setComposing(post) },
        ...(post.state === POST_STATES.PUBLISHED
          ? [
              {
                label: t(post.isPinned ? "unpin" : "pin"),
                icon: post.isPinned ? PinOff : Pin,
                onClick: () => void togglePin(post),
              },
            ]
          : []),
        { label: t("delete"), icon: Trash2, onClick: () => setRemoving(post) },
      ]}
    />
  );

  const renderPosts = (posts: readonly ClassPost[]) =>
    posts.length ? (
      <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
        {posts.map((post) => (
          <li key={post.id}>
            <PostCard
              title={post.title}
              body={post.body}
              isPinned={post.isPinned}
              isDraft={post.state === POST_STATES.DRAFT}
              meta={metaOf(post)}
              actions={isReadOnly ? undefined : menuOf(post)}
            />
          </li>
        ))}
      </ul>
    ) : (
      <p className="rounded-card border border-dashed border-border p-5 text-sm text-fg-muted">
        {t(isReadOnly ? "emptyArchived" : "emptyTeacher")}
      </p>
    );

  return (
    <section className="min-w-0 space-y-3" aria-labelledby="class-posts">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="class-posts" className="text-lg font-semibold">
          {t("title")}
        </h2>
        {isReadOnly ? null : (
          <Button
            variant="secondary"
            size="sm"
            icon={<Icon icon={PenLine} size="sm" />}
            label={t("write")}
            onClick={() => setComposing(NEW_POST)}
          />
        )}
      </div>
      {children(renderPosts)}
      {composing ? (
        <PostComposer
          key={editing?.id ?? NEW_POST}
          post={editing}
          classId={classId}
          renderPicker={renderPicker}
          onSave={save}
          onClose={() => setComposing(null)}
        />
      ) : null}
      <Dialog
        isOpen={removing !== null}
        onOpenChange={(open) => {
          if (!open && !isRemoving) setRemoving(null);
        }}
        purpose="required"
      >
        <DialogHeader title={t("deleteTitle")} />
        <div className="space-y-4 p-5">
          <p className="text-sm font-medium break-words">{removing?.title}</p>
          <p className="text-sm text-fg-muted">{t("deleteNote")}</p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="secondary"
              label={t("compose.cancel")}
              isDisabled={isRemoving}
              onClick={() => setRemoving(null)}
            />
            <Button
              variant="destructive"
              label={t("delete")}
              isLoading={isRemoving}
              onClick={() => {
                if (removing) void remove(removing);
              }}
            />
          </div>
        </div>
      </Dialog>
    </section>
  );
}
