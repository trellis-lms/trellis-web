"use client";
import { useLocale, useTranslations } from "next-intl";
import type { GradebookFigures as Figures } from "@/entities/instructor/gradebook/gradebook.types";
import type { Locale } from "@/i18n/routing";
import { formatNumber } from "@/shared/lib/format";

/** The figures of every row the filters leave; papers waiting for marking are in no score. */
export function GradebookFigures({ figures }: { figures: Figures }) {
  const t = useTranslations("gradebook"),
    locale = useLocale() as Locale;
  const number = (value: number) => formatNumber(value, locale);
  const items = [
    [t("figures.handedIn"), t("figures.ofTotal", { count: figures.handedIn, total: figures.rows })],
    [
      t("figures.average"),
      figures.average === null ? t("none") : t("figures.ofTen", { score: number(figures.average) }),
    ],
    [
      t("figures.range"),
      figures.lowest === null || figures.highest === null
        ? t("none")
        : t("figures.between", { lowest: number(figures.lowest), highest: number(figures.highest) }),
    ],
    [t("figures.toMark"), number(figures.toMark)],
  ];
  return (
    <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm" aria-label={t("figures.label")}>
      {items.map(([label, value]) => (
        <span key={label} className="flex items-baseline gap-2">
          <dt className="text-fg-muted">{label}</dt>
          <dd className="font-semibold tabular-nums">{value}</dd>
        </span>
      ))}
    </dl>
  );
}
