"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import type { Mistake } from "@/entities/learning/mistakes/mistakes.types";
import { BOARD_CARD_BORDER, BOARD_CARD_CLASS } from "@/features/learning/shared/games/panelLook";
import { cn } from "@/ui/lib/cn";
import { SOURCE_LOOK } from "../mistakes.ui";
import { useOriginTitle } from "../useOriginTitle";
import { SESSION_ACTIONS_CLASSES } from "../../review/session/reviewSession.constants";

type Props = {
  entry: Mistake;
  /** A player beside the question on a wide screen, under it on a narrow one. */
  aside?: ReactNode;
  actions: ReactNode;
  children: ReactNode;
};

/** The card a retry is asked on: where the question came from, the question, and one row of actions. */
export function PracticeCard({ entry, aside, actions, children }: Props) {
  const t = useTranslations("mistakes.row");
  const origin = entry.origins[0];
  const originTitle = useOriginTitle();
  return (
    <article
      className={cn(
        "mx-auto grid w-full min-w-0 overflow-hidden rounded-card border",
        BOARD_CARD_CLASS,
        BOARD_CARD_BORDER,
        aside ? "lg:grid-cols-2" : "max-w-3xl",
      )}
    >
      {aside ? (
        <div className="order-last min-w-0 border-t border-border lg:order-none lg:border-t-0 lg:border-r">
          {aside}
        </div>
      ) : null}
      <div className="flex min-w-0 flex-col gap-5 p-5 md:p-6">
        <p className="flex min-w-0 items-start gap-2 text-xs text-fg-muted">
          <Icon icon={SOURCE_LOOK[entry.source].icon} size="sm" className="shrink-0" />
          <span className="min-w-0 break-words">
            {[origin && originTitle(origin.title), origin?.note, t("misses", { count: entry.misses })]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </p>
        {children}
        <div className={cn(SESSION_ACTIONS_CLASSES, "md:mt-auto md:border-t md:pt-5")}>
          <div className="flex flex-wrap justify-end gap-2">{actions}</div>
        </div>
      </div>
    </article>
  );
}
