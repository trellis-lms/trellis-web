"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { isLocalImage } from "@/entities/learning/examText/examImage";
import { useExamPicture } from "@/entities/learning/examText/useExamPicture";
import { SAVED_MEDIA_REF } from "@/entities/media/media.constants";
import { useMediaUrl } from "@/entities/media/media.queries";
import { ImageOff } from "@/ui/icons/lucide";

const FRAME =
  "h-auto max-h-72 w-auto max-w-full rounded-control border border-border bg-surface object-contain";
/** A picture that fails again on a fresh link is not coming; it says so rather than asking forever. */
const MAX_RELOADS = 1;
/** The space a saved picture holds while its link loads, when its size is not known. */
const PLACEHOLDER = { width: 320, height: 180 } as const;

/**
 * A picture from an exam's text, on its own row at its own size, never wider than the column.
 * A picture pasted but not saved comes from this browser; a saved one from storage through a
 * short-lived link. One that cannot be shown says so instead of leaving a gap the student would
 * read as part of the question.
 */
export function ExamImage({ id, alt }: { id: string; alt: string }) {
  const isDraft = isLocalImage(id);
  const local = useExamPicture(id, isDraft);
  const isSaved = SAVED_MEDIA_REF.test(id);
  const link = useMediaUrl(id, isSaved);
  const [reloads, setReloads] = useState(0);
  if (local)
    return (
      <span className="my-2 block">
        {/* An object URL of this browser's own bytes: there is nothing for the optimiser to fetch. */}
        <Image
          src={local.url}
          alt={alt}
          width={local.width}
          height={local.height}
          unoptimized
          className={FRAME}
        />
      </span>
    );
  const isReading = isDraft && local === undefined;
  if (!isReading && (!isSaved || link.isError || reloads > MAX_RELOADS))
    return <MissingImage alt={alt} isElsewhere={isDraft} />;
  if (!link.data)
    return (
      <span className="my-2 block" role="status" aria-label={alt}>
        {/* A span, not the design system's skeleton (a div): the text this sits in is a paragraph. */}
        <span
          aria-hidden="true"
          className="block max-w-full animate-pulse rounded-control bg-surface-sunken"
          style={{ width: PLACEHOLDER.width, height: PLACEHOLDER.height }}
        />
      </span>
    );
  return (
    <span className="my-2 block">
      {/* A presigned link that lapses in a minute: the optimiser would cache a dead URL. */}
      <Image
        src={link.data.url}
        alt={alt}
        width={link.data.width ?? PLACEHOLDER.width}
        height={link.data.height ?? PLACEHOLDER.height}
        unoptimized
        className={FRAME}
        // A link that lapsed before the picture loaded: ask for a fresh one.
        onLoad={() => setReloads(0)}
        onError={() => {
          setReloads((count) => count + 1);
          if (reloads < MAX_RELOADS) void link.refetch();
        }}
      />
    </span>
  );
}

/** `isElsewhere`: pasted on another device and not uploaded from there yet. */
function MissingImage({ alt, isElsewhere }: { alt: string; isElsewhere: boolean }) {
  const t = useTranslations("examBuilder.image");
  return (
    <span className="my-2 flex w-fit items-center gap-2 rounded-control border border-dashed border-border-strong bg-surface-sunken px-3 py-2 text-sm font-normal text-fg-muted">
      <Icon icon={ImageOff} size="sm" />
      {t(isElsewhere ? "notOnDevice" : "missing", { alt })}
    </span>
  );
}
