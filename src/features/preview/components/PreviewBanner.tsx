"use client";

import { useTranslations } from "next-intl";
import { useEndPreview } from "@/entities/preview/preview.queries";
import { useRouter } from "@/i18n/navigation";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { Eye } from "@/ui/icons/lucide";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { usePreviewViewer } from "../providers/PreviewViewerProvider";

/** Always visible while previewing: who the view is for, which course, and the way out. */
export function PreviewBanner({ courseName }: { courseName?: string }) {
  const t = useTranslations("preview.banner");
  const router = useRouter();
  const { previewId, preview } = usePreviewViewer();
  const end = useEndPreview(previewId);

  // Leave even when ending fails: a 410 means it is already over, and Studio is where to go next.
  const exit = () => end.mutate(undefined, { onSettled: () => router.replace(STUDIO_ROUTES.studio) });

  return (
    <section
      aria-label={t("label")}
      className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-info-subtle p-4"
    >
      <div className="flex min-w-0 items-start gap-3">
        <Icon icon={Eye} size="md" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-fg">{t(`audience.${preview.audience}`)}</p>
          <p className="text-xs break-words text-fg-muted">
            {courseName ? `${courseName} · ` : ""}
            {t(`version.${preview.contentVersion}`)}
          </p>
        </div>
      </div>
      <Button variant="secondary" size="sm" isLoading={end.isPending} onClick={exit} label={t("exit")} />
    </section>
  );
}
