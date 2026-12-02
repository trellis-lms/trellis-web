"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { FileInput } from "@astryxdesign/core/FileInput";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  CHAT_IMAGE_ACCEPT,
  CHAT_MAX_FILE_BYTES,
  CHAT_MAX_MEDIA,
  CHAT_PICKERS,
  CHAT_PICKER_WIDTH,
} from "@/entities/messaging/messaging.constants";
import { CHAT_EMOJI, CHAT_GIFS, CHAT_STICKERS } from "@/entities/messaging/messaging.fixtures";
import type { ChatMedia } from "@/entities/messaging/messaging.types";
import { MessageMedia } from "./MessageMedia";

type Picker = (typeof CHAT_PICKERS)[keyof typeof CHAT_PICKERS];
export function ChatMediaPicker({
  kind,
  remaining,
  onFiles,
  onMedia,
  onEmoji,
  onClose,
}: {
  kind: Picker;
  remaining: number;
  onFiles: (files: File[]) => boolean;
  onMedia: (item: ChatMedia) => void;
  onEmoji: (emoji: string) => void;
  onClose: () => void;
}) {
  const t = useTranslations("messaging");
  const [files, setFiles] = useState<File[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState(false);
  const catalog = kind === CHAT_PICKERS.GIF ? CHAT_GIFS : CHAT_STICKERS;
  const rows = catalog.filter((item) =>
    (item.preset ? t(`presets.${item.preset}`) : item.name)
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      purpose="form"
      width={CHAT_PICKER_WIDTH}
    >
      <DialogHeader
        title={t(`pickers.${kind}`)}
        onOpenChange={(open) => {
          if (!open) {
            onClose();
          }
        }}
      />
      <div className="flex flex-col gap-4 p-4">
        {kind === CHAT_PICKERS.IMAGE ? (
          <>
            <FileInput
              label={t("selectImages")}
              value={files}
              onChange={(value) => {
                setFiles(value ? (Array.isArray(value) ? value : [value]) : []);
                setError(false);
              }}
              accept={CHAT_IMAGE_ACCEPT}
              isMultiple
              maxSize={CHAT_MAX_FILE_BYTES}
              maxFiles={Math.min(remaining, CHAT_MAX_MEDIA)}
              mode="dropzone"
              description={t("mediaLimits")}
              placeholder={t("selectImages")}
            />
            <p className="text-xs text-fg-muted">{t("localFiles")}</p>
            {error ? (
              <p role="alert" className="text-sm text-danger">
                {t("errors.media")}
              </p>
            ) : null}
            <Button
              variant="primary"
              label={t("addToMessage")}
              isDisabled={!files.length || remaining <= 0}
              onClick={() => {
                if (onFiles(files)) {
                  onClose();
                } else {
                  setError(true);
                }
              }}
            />
          </>
        ) : kind === CHAT_PICKERS.EMOJI ? (
          <div className="grid grid-cols-4 gap-3">
            {CHAT_EMOJI.map((emoji) => (
              <Button
                key={emoji}
                variant="secondary"
                label={emoji}
                onClick={() => {
                  onEmoji(emoji);
                  onClose();
                }}
              />
            ))}
          </div>
        ) : (
          <>
            <TextInput label={t("searchMedia")} value={query} onChange={setQuery} />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {rows.map((item) => (
                <div key={item.id} className="flex flex-col items-center gap-2 rounded-control p-1">
                  <MessageMedia media={item} />
                  <Button
                    label={t("chooseMedia", { name: item.preset ? t(`presets.${item.preset}`) : item.name })}
                    isDisabled={remaining <= 0}
                    onClick={() => {
                      onMedia(item);
                      onClose();
                    }}
                  />
                </div>
              ))}
            </div>
            {!rows.length ? <EmptyState title={t("noResults")} description={t("clearSearchHint")} /> : null}
            <p className="text-xs text-fg-muted">{t("bundledMedia")}</p>
          </>
        )}
      </div>
    </Dialog>
  );
}
