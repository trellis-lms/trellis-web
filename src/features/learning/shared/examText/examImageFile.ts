import { EXAM_IMAGE } from "@/entities/learning/examText/examText.constants";
import type { StoredExamImage } from "@/entities/learning/examText/examImages.preview";

export const IMAGE_FILE_ERRORS = {
  NOT_IMAGE: "notImage",
  TOO_LARGE: "tooLarge",
  UNREADABLE: "unreadable",
} as const;
export type ImageFileError = (typeof IMAGE_FILE_ERRORS)[keyof typeof IMAGE_FILE_ERRORS];

/** The first picture among pasted or dropped files, if any. */
export function firstImage(files: FileList | null | undefined): File | undefined {
  return Array.from(files ?? []).find((file) => file.type.startsWith(EXAM_IMAGE.TYPE_PREFIX));
}

/** Decodes a picture and redraws it no wider or taller than the exam needs, as WebP. */
export async function shrinkImage(
  file: File,
): Promise<{ ok: true; image: StoredExamImage } | { ok: false; error: ImageFileError }> {
  if (!file.type.startsWith(EXAM_IMAGE.TYPE_PREFIX)) return { ok: false, error: IMAGE_FILE_ERRORS.NOT_IMAGE };
  if (file.size > EXAM_IMAGE.MAX_INPUT_BYTES) return { ok: false, error: IMAGE_FILE_ERRORS.TOO_LARGE };
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, EXAM_IMAGE.MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return { ok: false, error: IMAGE_FILE_ERRORS.UNREADABLE };
    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    return {
      ok: true,
      image: { dataUrl: canvas.toDataURL(EXAM_IMAGE.OUTPUT_TYPE, EXAM_IMAGE.OUTPUT_QUALITY), width, height },
    };
  } catch {
    return { ok: false, error: IMAGE_FILE_ERRORS.UNREADABLE };
  }
}
