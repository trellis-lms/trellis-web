"use client";

import { useTranslations } from "next-intl";
import type { PreviewUnavailableSection as SectionKey } from "@/entities/preview/preview.constants";
import { Lock } from "@/ui/icons/lucide";
import { Icon } from "@astryxdesign/core/Icon";

/** A part of the course that needs a global scope, which a preview deliberately does not have. */
export function PreviewUnavailableSection({ section }: { section: SectionKey }) {
  const t = useTranslations("preview");
  return (
    <section className="flex items-start gap-3 rounded-card border border-border bg-surface p-4">
      <Icon icon={Lock} size="md" />
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-fg">{t(`sections.${section}`)}</h2>
        <p className="text-sm text-fg-muted">{t("unavailable")}</p>
      </div>
    </section>
  );
}
