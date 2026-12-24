"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { MISTAKE_SOURCES, MISTAKE_STATES } from "@/entities/learning/mistakes/mistakes.constants";
import { filterMistakes } from "@/entities/learning/mistakes/mistakes.selectors";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { BookX } from "@/ui/icons/lucide";
import { IconTile } from "@/ui/primitives/IconTile";
import { useMistakes } from "./useMistakes";

/** From a released paper to its misses in the notebook; nothing once they are all fixed. */
export function ResultMistakesNote({ roundId }: { roundId: string }) {
  const t = useTranslations("mistakes.result"),
    mistakes = useMistakes();
  if (!mistakes) return null;
  const origin = `${MISTAKE_SOURCES.EXAM}:${roundId}`;
  const count = filterMistakes(mistakes.notebook.entries, {
    source: MISTAKE_SOURCES.EXAM,
    origin,
    state: MISTAKE_STATES.OPEN,
    query: "",
  }).length;
  if (!count) return null;
  return (
    <section className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface p-4">
      <div className="flex min-w-0 flex-1 basis-64 items-center gap-3">
        <IconTile icon={BookX} className="bg-tint-rose" />
        <div className="min-w-0">
          <h2 className="font-semibold break-words">{t("title", { count })}</h2>
          <p className="mt-1 text-sm text-fg-muted">{t("note")}</p>
        </div>
      </div>
      <Button variant="secondary" label={t("open")} href={LEARNING_ROUTES.mistakesOf(origin)} />
    </section>
  );
}
