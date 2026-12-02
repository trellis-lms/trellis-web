"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { CHAT_PRESET_IDS, MEDIA_KINDS } from "@/entities/messaging/messaging.constants";
import type { ChatMedia } from "@/entities/messaging/messaging.types";

const EXPANDED_FIGURE_CLASSES = "flex min-w-0 max-w-full flex-col gap-1";
const MESSAGE_FIGURE_CLASSES = "flex w-fit min-w-0 max-w-56 flex-col gap-1";
const MESSAGE_IMAGE_CLASSES = "max-h-40 max-w-full rounded-control object-contain";
const COMPACT_IMAGE_CLASSES = "max-h-16 max-w-24 rounded-control object-contain";
const EXPANDED_IMAGE_CLASSES = "max-h-128 max-w-full rounded-control object-contain";

export function MessageMedia({
  media,
  onPreview,
  isCompact = false,
  isExpanded = false,
}: {
  media: ChatMedia;
  onPreview?: (item: ChatMedia) => void;
  isCompact?: boolean;
  isExpanded?: boolean;
}) {
  const t = useTranslations("messaging");
  const [playing, setPlaying] = useState(false);
  if (media.kind === MEDIA_KINDS.STICKER) {
    return (
      <figure className="inline-flex items-center justify-center p-1">
        <span
          role="img"
          aria-label={t(`presets.${media.preset ?? CHAT_PRESET_IDS.STUDY}`)}
          className="inline-flex size-9 items-center justify-center text-3xl"
        >
          {media.symbol}
        </span>
        <figcaption className="sr-only">{t(`presets.${media.preset ?? CHAT_PRESET_IDS.STUDY}`)}</figcaption>
      </figure>
    );
  }
  const animated = media.kind === MEDIA_KINDS.GIF;
  return (
    <figure className={isExpanded ? EXPANDED_FIGURE_CLASSES : MESSAGE_FIGURE_CLASSES}>
      {animated && !playing && !media.poster ? (
        <div className="grid h-20 place-items-center rounded-control bg-surface-sunken text-sm text-fg-muted">
          {t("gifPaused")}
        </div>
      ) : (
        // Blob previews are browser-local; next/image cannot optimize these resources.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={animated && !playing ? media.poster : media.url}
          alt={media.preset ? t(`presets.${media.preset}`) : media.name}
          className={
            isExpanded ? EXPANDED_IMAGE_CLASSES : isCompact ? COMPACT_IMAGE_CLASSES : MESSAGE_IMAGE_CLASSES
          }
        />
      )}
      <figcaption className="flex flex-wrap items-center gap-2">
        <span className="sr-only">{media.preset ? t(`presets.${media.preset}`) : media.name}</span>
        {animated ? (
          <Button
            size="sm"
            variant="ghost"
            label={t(playing ? "pauseGif" : "playGif")}
            onClick={() => setPlaying(!playing)}
          />
        ) : onPreview ? (
          <Button size="sm" variant="ghost" label={t("previewImage")} onClick={() => onPreview(media)} />
        ) : null}
      </figcaption>
    </figure>
  );
}
