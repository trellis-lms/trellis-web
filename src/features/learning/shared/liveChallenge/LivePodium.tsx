"use client";
import { useLocale, useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import type { LiveBoardRow } from "@/entities/liveChallenge/liveChallenge.types";
import type { Locale } from "@/i18n/routing";
import { formatNumber } from "@/shared/lib/format";
import { Crown } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

/** Second, first, third from left to right, as on a real podium; read out in order of rank. */
const STEPS = [
  { order: "order-2", height: "h-40", tall: "h-56 xl:h-72", tone: "bg-tint-amber", ink: "text-warning" },
  { order: "order-1", height: "h-28", tall: "h-40 xl:h-52", tone: "bg-info-subtle", ink: "text-info" },
  { order: "order-3", height: "h-20", tall: "h-28 xl:h-36", tone: "bg-tint-rose", ink: "text-danger" },
] as const;

/** The three best places of the game. Players level on points keep the same place number. */
export function LivePodium({ rows, isLarge = false }: { rows: readonly LiveBoardRow[]; isLarge?: boolean }) {
  const t = useTranslations("liveChallenge.board"),
    locale = useLocale() as Locale;
  return (
    <ol
      aria-label={t("podium")}
      className={cn("mx-auto flex w-full items-end justify-center gap-3", isLarge ? "max-w-5xl" : "max-w-xl")}
    >
      {rows.slice(0, STEPS.length).map((row, index) => {
        const step = STEPS[index] ?? STEPS[0];
        return (
          <li
            key={row.id}
            className={cn("flex max-w-1/3 min-w-0 flex-1 flex-col items-center gap-2", step.order)}
          >
            {row.rank === 1 ? <Icon icon={Crown} size="lg" className="text-warning" /> : null}
            <span
              className={cn(
                "w-full text-center font-semibold break-words",
                isLarge ? "text-2xl xl:text-4xl" : "text-base",
              )}
            >
              {row.name}
            </span>
            <span
              className={cn(
                "flex w-full origin-bottom animate-grow-y flex-col items-center justify-center rounded-t-card",
                isLarge ? step.tall : step.height,
                step.tone,
              )}
            >
              <span
                className={cn(
                  "font-semibold tabular-nums",
                  isLarge ? "text-5xl xl:text-7xl" : "text-3xl",
                  step.ink,
                )}
              >
                {row.rank}
              </span>
              <span className={cn("font-medium tabular-nums", isLarge ? "text-xl xl:text-2xl" : "text-sm")}>
                {t("points", { points: formatNumber(row.points, locale) })}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
