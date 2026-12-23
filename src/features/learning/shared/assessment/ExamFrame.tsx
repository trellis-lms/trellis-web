"use client";
import type { ComponentProps, ReactNode } from "react";
import { useLocale } from "next-intl";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import { ToastViewport } from "@astryxdesign/core/Toast";
import { TOAST_POSITION } from "@/shared/constants/toast";

/** The paper's header stays on screen, so a toast always starts below it: it holds the timer and hand-in. */

/**
 * What the exam page needs in place of the app shell: Astryx's component messages and the toast
 * viewport (the leave warning is a toast). No sidebar, top bar, header or footer: a taker has no
 * way out of the paper except the page itself.
 */
export function ExamFrame({
  componentMessages,
  children,
}: {
  componentMessages: ComponentProps<typeof InternationalizationProvider>["messages"];
  children: ReactNode;
}) {
  const locale = useLocale();
  return (
    <InternationalizationProvider locale={locale} messages={componentMessages}>
      <ToastViewport position={TOAST_POSITION}>{children}</ToastViewport>
    </InternationalizationProvider>
  );
}
