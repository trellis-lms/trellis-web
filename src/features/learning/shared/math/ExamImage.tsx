"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { useExamImage } from "@/entities/learning/examText/examImages.preview";
import { ImageOff } from "@/ui/icons/lucide";

/**
 * A picture from an exam's text, on its own row at its own size, never wider than the column.
 * A tag whose file is not here (pasted on another browser in the sample) says so instead of
 * leaving a gap the student would read as part of the question.
 */
export function ExamImage({ id, alt }: { id: string; alt: string }) {
  const t = useTranslations("examBuilder.image");
  const image = useExamImage(id);
  if (!image)
    return (
      <span className="my-2 flex w-fit items-center gap-2 rounded-control border border-dashed border-border-strong bg-surface-sunken px-3 py-2 text-sm font-normal text-fg-muted">
        <Icon icon={ImageOff} size="sm" />
        {t("missing", { alt })}
      </span>
    );
  return (
    <span className="my-2 block">
      {/* A data URL from this browser's store: there is nothing for the optimiser to fetch. */}
      <Image
        src={image.dataUrl}
        alt={alt}
        width={image.width}
        height={image.height}
        unoptimized
        className="h-auto max-h-72 w-auto max-w-full rounded-control border border-border bg-surface object-contain"
      />
    </span>
  );
}
