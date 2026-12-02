"use client";

import { useEffect, useRef } from "react";
import {
  CHAT_IMAGE_MIME_TYPES,
  CHAT_MAX_FILE_BYTES,
  CHAT_MAX_MEDIA,
  CHAT_GIF_MIME_TYPE,
  MEDIA_KINDS,
} from "@/entities/messaging/messaging.constants";
import type { ChatMedia } from "@/entities/messaging/messaging.types";

export function useLocalChatMedia() {
  const urls = useRef(new Set<string>());
  const sequence = useRef(0);
  useEffect(() => {
    const owned = urls.current;
    return () => {
      owned.forEach((url) => URL.revokeObjectURL(url));
      owned.clear();
    };
  }, []);
  function create(files: File[], remaining: number): ChatMedia[] | null {
    if (
      files.length > remaining ||
      files.length > CHAT_MAX_MEDIA ||
      files.some(
        (file) =>
          !file.size ||
          file.size > CHAT_MAX_FILE_BYTES ||
          !CHAT_IMAGE_MIME_TYPES.some((mime) => mime === file.type),
      )
    ) {
      return null;
    }
    return files.map((file) => {
      const url = URL.createObjectURL(file);
      urls.current.add(url);
      sequence.current += 1;
      return {
        id: `local-media-${sequence.current}`,
        kind: file.type === CHAT_GIF_MIME_TYPE ? MEDIA_KINDS.GIF : MEDIA_KINDS.IMAGE,
        name: file.name,
        url,
        bytes: file.size,
        mime: file.type,
      };
    });
  }
  function release(items: ChatMedia[]) {
    items.forEach((item) => {
      if (urls.current.delete(item.url)) {
        URL.revokeObjectURL(item.url);
      }
    });
  }
  function clear() {
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current.clear();
  }
  return { create, release, clear };
}
