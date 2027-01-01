"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

/** Says calmly that the server cannot translate now, and where translating works. */
export function TranslationUnavailableNotice({ children }: { children?: ReactNode }) {
  const t = useTranslations("videoStudy.translation.unavailable");
  return (
    <div role="status" className="rounded-control bg-info-subtle px-3 py-2 text-xs text-fg">
      <p className="font-semibold">{t("title")}</p>
      <p className="mt-1">{t("text")}</p>
      {children}
    </div>
  );
}
