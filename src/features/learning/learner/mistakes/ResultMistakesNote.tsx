"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { useIsAreaOpen } from "@/entities/appConfig/appConfig.queries";
import { MISTAKE_SOURCES } from "@/entities/learning/mistakes/mistakes.constants";
import { useOpenMistakeCount } from "@/entities/learning/mistakes/mistakes.queries";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { AREA_SWITCHES } from "@/shared/lib/featureFlags";
import { BookX } from "@/ui/icons/lucide";
import { IconTile } from "@/ui/primitives/IconTile";

/** From a released paper to its misses in the notebook; nothing once they are all fixed. */
export function ResultMistakesNote({ roundId }: { roundId: string }) {
  // The notebook is study, so it closes with My learning while results stay open.
  return useIsAreaOpen(AREA_SWITCHES.MY_LEARNING) ? <MistakesNote roundId={roundId} /> : null;
}

function MistakesNote({ roundId }: { roundId: string }) {
  const t = useTranslations("mistakes.result");
  const origin = `${MISTAKE_SOURCES.EXAM}:${roundId}`;
  const count = useOpenMistakeCount({ source: "", origin });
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
