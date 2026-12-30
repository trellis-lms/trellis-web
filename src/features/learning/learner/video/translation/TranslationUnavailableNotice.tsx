"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";

/** A phone or a tablet: only the wording depends on it, never what the app can do. */
const TOUCH_DEVICE_QUERY = "(pointer: coarse)";

/** Says calmly that the server cannot translate now, and where translating works. */
export function TranslationUnavailableNotice({ children }: { children?: ReactNode }) {
  const t = useTranslations("videoStudy.translation.unavailable");
  const isTouchDevice = useMediaQuery(TOUCH_DEVICE_QUERY);
  return (
    <div role="status" className="rounded-control bg-info-subtle px-3 py-2 text-xs text-fg">
      <p className="font-semibold">{isTouchDevice ? t("phoneTitle") : t("browserTitle")}</p>
      <p className="mt-1">{t("text")}</p>
      {children}
    </div>
  );
}
