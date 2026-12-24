import { hasCardReadings } from "@/entities/learning/videoStudy/videoStudy.pronunciation";

/** How a word is said, on its own line under the word. Nothing when the reading is not known. */
export function WordReading({ pronunciation }: { pronunciation: readonly string[] }) {
  return hasCardReadings(pronunciation) ? (
    <span className="block text-xs font-normal break-words text-fg-muted">{pronunciation.join(" ")}</span>
  ) : null;
}
