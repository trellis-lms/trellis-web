"use client";
import { HStack } from "@astryxdesign/core/Stack";
import type { ComponentProps } from "react";
import { useLocale, useTranslations } from "next-intl";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import { Button } from "@astryxdesign/core/Button";
import { StudyPackViewer } from "./StudyPackViewer";
import { LocaleSwitcher } from "@/app/[locale]/_components/LocaleSwitcher";
import { ThemeToggle } from "@/app/[locale]/_components/ThemeToggle";
import { STUDY_PACK_ROUTES } from "@/shared/constants/routes/studyPack.routes";
export function PublicStudyPackPage({
  token,
  messages,
}: {
  token: string;
  messages: ComponentProps<typeof InternationalizationProvider>["messages"];
}) {
  const locale = useLocale(),
    t = useTranslations("studyPacks");
  return (
    <InternationalizationProvider locale={locale} messages={messages}>
      <main className="mx-auto w-full max-w-4xl min-w-0 space-y-6 px-4 py-6 md:px-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-semibold">{t("title")}</h1>
          <HStack className="flex items-center gap-2">
            <LocaleSwitcher isCompact />
            <ThemeToggle />
          </HStack>
        </header>
        <p className="rounded-control bg-warning-subtle p-3 text-xs">{t("mockShareNote")}</p>
        <StudyPackViewer token={token} guest />
        <Button variant="ghost" label={t("myLibrary")} href={STUDY_PACK_ROUTES.learning} />
      </main>
    </InternationalizationProvider>
  );
}
