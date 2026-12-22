"use client";

import dynamic from "next/dynamic";
import type { ComponentProps, ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import { Button } from "@astryxdesign/core/Button";
import { usePathname } from "@/i18n/navigation";
import { isFocusPath } from "@/shared/navigation/appAreas.utils";
import { cn } from "@/ui/lib/cn";
import { useInstructorPreview } from "./InstructorPreviewContext";

// Loaded on its own so pages that never need it stay light.
const VideoImportWatcher = dynamic(() =>
  import("../../videoLessons/import/VideoImportWatcher").then((module) => module.VideoImportWatcher),
);

type EnvironmentProps = {
  children: ReactNode;
  messages: ComponentProps<typeof InternationalizationProvider>["messages"];
};
export function InstructorPreviewEnvironment({ children, messages }: EnvironmentProps) {
  const locale = useLocale();
  return (
    <InternationalizationProvider locale={locale} messages={messages}>
      <Workspace>{children}</Workspace>
    </InternationalizationProvider>
  );
}
/**
 * The sample opens with the most data and full manage rights, so there is nothing to switch: the one
 * controls left are a quiet reset, because the sample is saved in this browser and edits persist, and an
 * empty start, to see the screens a brand-new teacher and student meet.
 */
function Workspace({ children }: { children: ReactNode }) {
  const t = useTranslations("instructor");
  const preview = useInstructorPreview();
  const pathname = usePathname();
  // A focus screen fills the flush panel, so the sample-data frame must pass the height down.
  const isFocus = isFocusPath(pathname);
  return (
    <div className={cn("flex min-w-0 flex-col gap-5", isFocus && "min-h-0 flex-1 gap-3 p-3")}>
      <VideoImportWatcher />
      <div
        key={`${preview.persona}:${preview.generation}`}
        className={cn(
          "min-w-0",
          isFocus && "flex min-h-0 flex-1 flex-col overflow-hidden rounded-card border border-border",
        )}
      >
        {children}
      </div>
      {isFocus ? null : (
        <div className="flex flex-wrap justify-end gap-2">
          <Button size="sm" variant="ghost" label={t("startBlank")} onClick={preview.startBlank} />
          <Button size="sm" variant="ghost" label={t("resetSample")} onClick={preview.reset} />
        </div>
      )}
    </div>
  );
}
