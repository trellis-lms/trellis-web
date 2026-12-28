"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { MISTAKE_STATES } from "@/entities/learning/mistakes/mistakes.constants";
import type { MistakeGroup } from "@/entities/learning/mistakes/mistakes.types";
import { useReturnLink } from "@/features/learning/hooks/useReturnLink";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { ChevronRight } from "@/ui/icons/lucide";
import { IconTile } from "@/ui/primitives/IconTile";
import { useSessionLink } from "../review/shared/useSessionLink";
import { MistakeRow } from "./MistakeRow";
import { originHref, SOURCE_LOOK } from "./mistakes.ui";
import { useOriginTitle } from "./useOriginTitle";

/** The misses of one paper, video or set, with the way back to it and a retry of just these. */
export function MistakeGroupCard({ group, now }: { group: MistakeGroup; now: Date }) {
  const t = useTranslations("mistakes.group"),
    tSources = useTranslations("mistakes.sources"),
    linkBack = useReturnLink(),
    sessionLink = useSessionLink();
  const { origin, entries } = group;
  const title = useOriginTitle()(origin.title);
  const look = SOURCE_LOOK[origin.source];
  const open = entries.filter((entry) => entry.state === MISTAKE_STATES.OPEN).length;
  const href = originHref(origin);
  return (
    <section
      aria-label={title}
      className="min-w-0 overflow-hidden rounded-card border border-border bg-surface"
    >
      <header className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
        <div className="flex min-w-0 flex-1 basis-60 items-center gap-3">
          <IconTile icon={look.icon} className={look.tile} />
          <div className="min-w-0">
            <h2 className="font-semibold break-words">{title}</h2>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-fg-muted">
              {[tSources(origin.source), origin.note].filter(Boolean).join(" · ")}
              {origin.isFormerClass ? <Badge variant="neutral" label={t("formerClass")} /> : null}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {href ? (
            <Button
              size="sm"
              variant="ghost"
              label={t(`open.${origin.source}`)}
              icon={<Icon icon={ChevronRight} size="sm" />}
              href={linkBack(href)}
            />
          ) : null}
          {open > 1 ? (
            <Button
              size="sm"
              variant="secondary"
              label={t("retry", { count: open })}
              {...sessionLink(LEARNING_ROUTES.mistakePractice({ origin: origin.key }))}
            />
          ) : null}
        </div>
      </header>
      <ul className="divide-y divide-border">
        {entries.map((entry) => (
          <MistakeRow key={entry.id} entry={entry} now={now} />
        ))}
      </ul>
    </section>
  );
}
