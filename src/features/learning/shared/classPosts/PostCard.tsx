"use client";
import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Pin } from "@/ui/icons/lucide";
import { PostText } from "./PostText";

/** More than this and a post opens folded, so one long post does not push the others away. */
const FOLD = { LINES: 6, CHARACTERS: 480 } as const;
const isLong = (body: string) => body.length > FOLD.CHARACTERS || body.split("\n").length > FOLD.LINES;

type Props = {
  title: string;
  body: string;
  isPinned: boolean;
  isDraft?: boolean;
  /** Who wrote it and when, already in words. */
  meta: string;
  actions?: ReactNode;
};

/** One post in a class's list, read in place. */
export function PostCard({ title, body, isPinned, isDraft = false, meta, actions }: Props) {
  const t = useTranslations("classPosts");
  const [isOpen, setOpen] = useState(false);
  const isFolded = isLong(body) && !isOpen;
  return (
    <article className="flex min-w-0 flex-col gap-2 p-4 sm:px-5">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold break-words">{title}</h3>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-fg-muted">
            {isPinned ? (
              <span className="inline-flex items-center gap-1 font-medium text-fg-brand">
                <Icon icon={Pin} size="xsm" />
                {t("pinned")}
              </span>
            ) : null}
            {isDraft ? <Badge variant="neutral" label={t("draft")} /> : null}
            <span>{meta}</span>
          </p>
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-1">{actions}</div> : null}
      </div>
      <PostText text={body} className={isFolded ? "line-clamp-6" : undefined} />
      {isLong(body) ? (
        <span className="-ml-2 self-start">
          <Button
            size="sm"
            variant="ghost"
            label={t(isOpen ? "showLess" : "showMore")}
            aria-expanded={isOpen}
            onClick={() => setOpen(!isOpen)}
          />
        </span>
      ) : null}
    </article>
  );
}
