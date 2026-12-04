"use client";
import type { ComponentProps, ReactNode } from "react";
import { useLocale } from "next-intl";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
export type MessagingComponentMessages = NonNullable<
  ComponentProps<typeof InternationalizationProvider>["messages"]
>;
export function MessagingInternationalization({
  messages,
  children,
}: {
  messages: MessagingComponentMessages;
  children: ReactNode;
}) {
  const locale = useLocale();
  return (
    <InternationalizationProvider locale={locale} messages={messages}>
      {children}
    </InternationalizationProvider>
  );
}
