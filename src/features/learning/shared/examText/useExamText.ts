"use client";

import { useCallback, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { normalizeExamText } from "@/entities/learning/examText/examText.normalize";
import { parseExamText } from "@/entities/learning/examText/examText.parser";
import type { ExamDraft } from "@/entities/learning/examText/examText.types";

/** The text being written and what it parses to; the page and the workspace both read and change it. */
export type ExamText = {
  text: string;
  /** Every finished change of the text goes through here and is normalised. */
  setText: Dispatch<SetStateAction<string>>;
  /** Text an input method is still composing, kept as typed so the composition is not broken. */
  setComposingText: (text: string) => void;
  title: string;
  setTitle: (title: string) => void;
  draft: ExamDraft;
};

export function useExamText(initial?: { title: string; text: string }): ExamText {
  const [text, setComposingText] = useState(() => normalizeExamText(initial?.text ?? ""));
  const [title, setTitle] = useState(initial?.title ?? "");
  const draft = useMemo(() => parseExamText(text), [text]);
  const setText = useCallback(
    (next: SetStateAction<string>) =>
      setComposingText((current) => normalizeExamText(typeof next === "function" ? next(current) : next)),
    [],
  );
  return { text, setText, setComposingText, title, setTitle, draft };
}
