"use client";

import { useEffect, useState } from "react";
import { examPictures } from "./examPictures";

export type ExamPicture = { url: string; width: number; height: number };

/**
 * A picture this browser holds, behind an object URL that is revoked when it is no longer drawn.
 * `undefined` while it is being read, `null` when this browser does not hold it.
 */
export function useExamPicture(id: string, enabled: boolean): ExamPicture | null | undefined {
  const [read, setRead] = useState<{ id: string; picture: ExamPicture | null }>();

  useEffect(() => {
    if (!enabled) return;
    let url: string | undefined;
    let isGone = false;
    const release = () => {
      if (url) URL.revokeObjectURL(url);
      url = undefined;
    };
    const load = async () => {
      const image = await examPictures.read(id);
      // A ref's bytes never change, so an URL already made stays.
      if (isGone || (image && url)) return;
      release();
      if (image) url = URL.createObjectURL(image.blob);
      setRead({ id, picture: image && url ? { url, width: image.width, height: image.height } : null });
    };
    const unsubscribe = examPictures.subscribe(() => void load());
    void load();
    return () => {
      isGone = true;
      unsubscribe();
      release();
    };
  }, [id, enabled]);

  return read?.id === id ? read.picture : undefined;
}
