"use client";

import { useRef, useState } from "react";
import { examImageIds, isLocalImage, replaceExamImages } from "@/entities/learning/examText/examImage";
import {
  endExamDraft,
  examDraftId,
  examPictures,
  type StoredExamImage,
} from "@/entities/learning/examText/examPictures";
import { mediaApi } from "@/entities/media/media.api";
import { MEDIA_LIMITS } from "@/entities/media/media.constants";

export const PICTURE_UPLOAD_FAILURES = {
  /** The draft names a picture this browser does not hold (text pasted from another device). */
  MISSING: "missing",
  TOO_MANY: "tooMany",
  /** Storage refused the bytes or could not be reached. */
  STORAGE: "storage",
  /** The API refused the request or the confirmation; `cause` says why. */
  API: "api",
} as const;
export type PictureUploadFailure = (typeof PICTURE_UPLOAD_FAILURES)[keyof typeof PICTURE_UPLOAD_FAILURES];

export class PictureUploadError extends Error {
  constructor(
    readonly failure: PictureUploadFailure,
    override readonly cause?: unknown,
  ) {
    super(failure);
  }
}

export type PictureProgress = { done: number; total: number };

/** Every string in a request with its picture tags rewritten. */
const rewrite = <T>(value: T, refs: ReadonlyMap<string, string>): T =>
  JSON.parse(JSON.stringify(value), (_key, field: unknown) =>
    typeof field === "string" ? replaceExamImages(field, refs) : field,
  ) as T;

/**
 * Uploads the pictures a save needs before the save itself: each `local-` picture is requested,
 * sent straight to storage and confirmed, then the request names the stored pictures instead.
 * Pictures already uploaded by an earlier try in this dialog are not sent again. The local copies
 * are forgotten only once the save succeeded, so a failure keeps the draft for another try.
 */
export function useExamPictureUpload() {
  const uploaded = useRef(new Map<string, string>());
  const [progress, setProgress] = useState<PictureProgress | null>(null);

  /**
   * `keepMissing` leaves a picture this browser does not hold as it is, for content that may be
   * saved from another device than the one it was pasted on.
   */
  async function prepare<T>(request: T, { keepMissing = false } = {}): Promise<T> {
    const ids = examImageIds(JSON.stringify(request));
    if (ids.length > MEDIA_LIMITS.MAX_PER_EXAM)
      throw new PictureUploadError(PICTURE_UPLOAD_FAILURES.TOO_MANY);
    const pending = ids.filter((id) => isLocalImage(id) && !uploaded.current.has(id));
    // All of them before the first upload, so a missing one stops the save with nothing sent.
    const images: [string, StoredExamImage][] = [];
    for (const id of pending) {
      const image = await examPictures.read(id);
      if (image) images.push([id, image]);
      else if (!keepMissing) throw new PictureUploadError(PICTURE_UPLOAD_FAILURES.MISSING);
    }
    try {
      for (const [index, [id, image]] of images.entries()) {
        setProgress({ done: index, total: images.length });
        const bytes = image.blob;
        const upload = await apiStep(() =>
          mediaApi.requestUpload({ contentType: bytes.type, sizeBytes: bytes.size }),
        );
        try {
          await mediaApi.sendBytes(upload, bytes);
        } catch (cause) {
          throw new PictureUploadError(PICTURE_UPLOAD_FAILURES.STORAGE, cause);
        }
        const stored = await apiStep(() => mediaApi.complete(upload.id));
        uploaded.current.set(id, stored.id);
      }
    } finally {
      setProgress(null);
    }
    return rewrite(request, uploaded.current);
  }

  /**
   * After a successful save: the uploaded pictures now live on the server only, and what this
   * draft pasted but did not use goes with them.
   */
  async function settle(draftScope: string): Promise<void> {
    const sent = [...uploaded.current.keys()];
    uploaded.current.clear();
    const draftId = examDraftId(draftScope);
    endExamDraft(draftScope);
    await examPictures.forget(sent);
    await examPictures.discardDraft(draftId);
  }

  /** Draft ref to stored ref of everything uploaded and not yet settled. */
  const storedRefs = (): ReadonlyMap<string, string> => new Map(uploaded.current);

  return { prepare, settle, storedRefs, progress };
}

async function apiStep<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (cause) {
    throw new PictureUploadError(PICTURE_UPLOAD_FAILURES.API, cause);
  }
}
