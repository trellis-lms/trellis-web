"use client";

import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { parseExamText } from "@/entities/learning/examText/examText.parser";
import type { ExamDraft } from "@/entities/learning/examText/examText.types";

/** The text being written and what it parses to; the page and the workspace both read and change it. */
export type ExamText = {
  text: string;
  setText: Dispatch<SetStateAction<string>>;
  title: string;
  setTitle: (title: string) => void;
  draft: ExamDraft;
};

export function useExamText(initial?: { title: string; text: string }): ExamText {
  const [text, setText] = useState(initial?.text ?? "");
  const [title, setTitle] = useState(initial?.title ?? "");
  const draft = useMemo(() => parseExamText(text), [text]);
  return { text, setText, title, setTitle, draft };
}
