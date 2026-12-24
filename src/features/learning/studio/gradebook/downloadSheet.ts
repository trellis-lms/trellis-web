import { dayKey } from "@/shared/lib/format";
import { normalizeAnswer } from "@/shared/lib/normalizeAnswer";
import type { Sheet } from "@/shared/lib/xlsx";

const REVOKE_AFTER_MS = 10_000;
const fileWord = (text: string) =>
  normalizeAnswer(text)
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");

/** Writes the sheet in the browser and saves it under the given words and today's date. */
export async function downloadSheet(sheet: Sheet, words: readonly string[]): Promise<string> {
  const { writeXlsx, XLSX_TYPE } = await import("@/shared/lib/xlsx");
  const file = `${[...words.map(fileWord), dayKey(new Date().toISOString())].filter(Boolean).join("_")}.xlsx`;
  const url = URL.createObjectURL(new Blob([writeXlsx(sheet)], { type: XLSX_TYPE }));
  const link = document.createElement("a");
  link.href = url;
  link.download = file;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_AFTER_MS);
  return file;
}
