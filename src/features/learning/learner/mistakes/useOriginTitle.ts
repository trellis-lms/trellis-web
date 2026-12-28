"use client";
import { useTranslations } from "next-intl";

/** A video the server has no title for yet comes with an empty one; ids are never shown in its place. */
export function useOriginTitle() {
  const t = useTranslations("mistakes.group");
  return (title: string) => title.trim() || t("untitledVideo");
}
