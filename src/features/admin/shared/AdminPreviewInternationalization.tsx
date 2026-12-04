"use client";

import type { ReactNode } from "react";
import { useLocale } from "next-intl";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import vietnamese from "@astryxdesign/core/locales/vi-VN.generated.js";
import chinese from "@astryxdesign/core/locales/zh-CN.generated.js";
import { ToastViewport } from "@astryxdesign/core/Toast";

const COMPONENT_MESSAGES = {
  vi: vietnamese,
  zh: chinese,
};

export function AdminPreviewInternationalization({ children }: { children: ReactNode }) {
  const locale = useLocale();
  return (
    <InternationalizationProvider locale={locale} messages={COMPONENT_MESSAGES}>
      <ToastViewport>{children}</ToastViewport>
    </InternationalizationProvider>
  );
}
