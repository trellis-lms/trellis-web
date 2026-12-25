"use client";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { TrailName } from "@/shared/navigation/TrailName";
import { ArrowLeft } from "@/ui/icons/lucide";

/** The page for a new lesson: the form or its progress, then the lessons to go on with. */
export function NewLessonFrame({ children }: { children: ReactNode }) {
  const t = useTranslations("videoLessons.create");
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header className="min-w-0">
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2"
          icon={<Icon icon={ArrowLeft} size="sm" />}
          label={t("toList")}
          href={STUDIO_ROUTES.studioVideoLessons}
        />
        <TrailName name={t("title")} />
        <h1 className="mt-2 text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 max-w-3xl text-sm text-fg-muted">{t("description")}</p>
      </header>
      <div className="grid min-w-0 gap-4 lg:grid-cols-2 lg:items-start">{children}</div>
    </div>
  );
}
