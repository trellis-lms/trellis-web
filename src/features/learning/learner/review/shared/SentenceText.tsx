import { splitAroundWord } from "@/entities/learning/review/review.selectors";

export const SENTENCE_STYLE = "text-base leading-relaxed text-fg";
const HIGHLIGHT_STYLE = "rounded-control bg-surface-sunken px-1 font-semibold text-fg-brand";

/** The sentence with the saved word picked out, or the plain sentence when the word is not in it. */
export function SentenceText({ text, word }: { text: string; word: string }) {
  const parts = splitAroundWord(text, word);
  if (!parts) return <p className={SENTENCE_STYLE}>{text}</p>;
  return (
    <p className={SENTENCE_STYLE}>
      {parts.before}
      <mark className={HIGHLIGHT_STYLE}>{parts.match}</mark>
      {parts.after}
    </p>
  );
}
