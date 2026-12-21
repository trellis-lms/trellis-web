"use client";
import { useTranslations } from "next-intl";

const HOUR_MS = 3_600_000;
const HOURS_PER_DAY = 24;

/** How long until a moment, or since it, in whole days, then hours: "6 days left", "2 days ago". */
export function useTimeLeft(): (iso: string, nowIso: string) => string {
  const t = useTranslations("videoLessons.time");
  return (iso, nowIso) => {
    const difference = Date.parse(iso) - Date.parse(nowIso);
    const hours = Math.floor(Math.abs(difference) / HOUR_MS);
    const days = Math.floor(hours / HOURS_PER_DAY);
    if (difference >= 0) return days ? t("daysLeft", { count: days }) : t("hoursLeft", { count: hours });
    return days ? t("daysPast", { count: days }) : t("hoursPast", { count: hours });
  };
}
