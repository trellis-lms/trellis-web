"use client";

import { useImperativeHandle, useLayoutEffect, useMemo, useRef, type KeyboardEvent, type Ref } from "react";
import { EXAM_TOKEN_TONES as T } from "@/entities/learning/examText/examText.constants";
import { normalizeExamEdit } from "@/entities/learning/examText/examText.normalize";
import { tokenizeExamLine } from "@/entities/learning/examText/examText.parser";
import type { ExamTokenTone } from "@/entities/learning/examText/examText.types";
import { cn } from "@/ui/lib/cn";
import { firstImage } from "./examImageFile";

export type ExamEditorHandle = {
  /** Puts the caret at the start of a line and scrolls it into view. */
  revealLine: (line: number) => void;
  /** Replaces the selection with text and leaves the caret `caretBack` characters before its end. */
  insertInline: (text: string, caretBack?: number) => void;
  /** The caret offset, for edits the page builds itself. */
  caret: () => number;
};

const TONE_CLASS: Readonly<Record<ExamTokenTone, string>> = {
  [T.SECTION]: "font-semibold text-fg",
  [T.QUESTION]: "font-semibold text-info",
  [T.POINTS]: "text-warning",
  [T.CORRECT]: "font-semibold text-success",
  [T.LETTER]: "font-semibold text-danger",
  [T.KEYWORD]: "font-semibold text-warning",
  [T.PLAIN]: "",
};
/** An empty line still needs a glyph, or its overlay row collapses and the lines drift apart. */
const EMPTY_LINE = "​";
/** What a drag carrying files from the desktop announces in `dataTransfer.types`. */
const DRAGGED_FILES = "Files";
/** The revealed line lands a third of the way down, so the lines above it stay readable. */
const REVEAL_OFFSET_RATIO = 3;

function lineAt(value: string, offset: number) {
  let line = 0;
  for (let index = 0; index < offset; index += 1) if (value.charCodeAt(index) === 10) line += 1;
  return line;
}

/**
 * A plain textarea with a coloured copy of its text drawn underneath. Both share one font, padding
 * and wrapping, so every overlay row sits exactly under its line; the textarea text is transparent
 * and only its caret and selection show. No editor dependency: this is all the exam format needs.
 */
export function ExamTextEditor({
  value,
  onChange,
  onCompose,
  label,
  placeholder,
  issueLines,
  activeRange,
  cursorLine,
  onCursorLine,
  onImage,
  ref,
}: {
  value: string;
  onChange: (value: string) => void;
  /** The value while an input method is composing, which must reach the screen untouched. */
  onCompose: (value: string) => void;
  label: string;
  placeholder: string;
  issueLines: ReadonlySet<number>;
  activeRange: { start: number; end: number } | null;
  cursorLine: number | null;
  onCursorLine: (line: number) => void;
  /** A picture was pasted or dropped; text pastes go to the textarea as usual. */
  onImage?: (file: File) => void;
  ref?: Ref<ExamEditorHandle>;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const rowsRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const pendingCaret = useRef<number | null>(null);
  const lines = useMemo(() => value.split("\n").map(tokenizeExamLine), [value]);

  // The caret of a programmatic edit can only be placed once React has written the new value.
  useLayoutEffect(() => {
    const area = areaRef.current;
    if (!area || pendingCaret.current === null) return;
    area.setSelectionRange(pendingCaret.current, pendingCaret.current);
    pendingCaret.current = null;
  }, [value]);

  useImperativeHandle(ref, () => ({
    revealLine: (line) => {
      const area = areaRef.current;
      const scroller = scrollRef.current;
      const row = rowsRef.current?.children[line];
      if (!area || !scroller) return;
      const offset = value.split("\n").slice(0, line).join("\n").length + (line ? 1 : 0);
      area.focus({ preventScroll: true });
      area.setSelectionRange(offset, offset);
      if (row instanceof HTMLElement)
        scroller.scrollTo({
          top: row.offsetTop - scroller.clientHeight / REVEAL_OFFSET_RATIO,
          behavior: "smooth",
        });
      onCursorLine(line);
    },
    insertInline: (text, caretBack = 0) => {
      const area = areaRef.current;
      const start = area?.selectionStart ?? value.length;
      const end = area?.selectionEnd ?? value.length;
      pendingCaret.current = start + text.length - caretBack;
      onChange(value.slice(0, start) + text + value.slice(end));
      area?.focus();
    },
    caret: () => areaRef.current?.selectionStart ?? value.length,
  }));

  // Enter keeps the indent of the line it breaks, so the next choice lines up under the last one.
  const keepIndent = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.nativeEvent.isComposing) return;
    const area = event.currentTarget;
    const lineStart = area.value.lastIndexOf("\n", area.selectionStart - 1) + 1;
    const indent = /^[ \t]*/.exec(area.value.slice(lineStart, area.selectionStart))?.[0] ?? "";
    if (!indent) return;
    event.preventDefault();
    const start = area.selectionStart;
    pendingCaret.current = start + 1 + indent.length;
    onChange(`${area.value.slice(0, start)}\n${indent}${area.value.slice(area.selectionEnd)}`);
  };

  // Cleaning the value here, on the element, keeps the caret where React would send it to the end.
  const commit = (area: HTMLTextAreaElement) => {
    const next = normalizeExamEdit(area.value, area.selectionStart);
    if (next.text !== area.value) {
      area.value = next.text;
      area.setSelectionRange(next.caret, next.caret);
    }
    onChange(next.text);
    onCursorLine(lineAt(next.text, next.caret));
  };

  const reportCursor = () => {
    const area = areaRef.current;
    if (area) onCursorLine(lineAt(area.value, area.selectionStart));
  };

  return (
    <div
      ref={scrollRef}
      className="relative min-h-0 flex-1 overflow-auto bg-surface font-mono text-sm leading-6"
    >
      <div className="relative min-h-full w-max min-w-full">
        <div ref={rowsRef} aria-hidden className="pointer-events-none relative py-3">
          {lines.map((tokens, line) => {
            const isIssue = issueLines.has(line);
            const isActive = activeRange !== null && line >= activeRange.start && line <= activeRange.end;
            const indent = tokens[0]?.tone === T.PLAIN && !tokens[0].text.trim() ? tokens[0].text.length : 0;
            return (
              <div
                key={line}
                className={cn("flex", isIssue ? "bg-danger-subtle" : isActive && "bg-surface-hover")}
              >
                <span
                  className={cn(
                    "w-12 shrink-0 pr-4 text-right tabular-nums select-none",
                    isIssue
                      ? "font-semibold text-danger"
                      : line === cursorLine
                        ? "text-fg"
                        : "text-fg-subtle",
                  )}
                >
                  {line + 1}
                </span>
                <span className="relative pr-6 pl-3 whitespace-pre text-fg">
                  {indent ? <span className="absolute inset-y-0 left-4 w-px bg-border" /> : null}
                  {tokens.length
                    ? tokens.map((token, index) => (
                        <span key={index} className={TONE_CLASS[token.tone]}>
                          {token.text}
                        </span>
                      ))
                    : EMPTY_LINE}
                </span>
              </div>
            );
          })}
        </div>
        <textarea
          ref={areaRef}
          value={value}
          aria-label={label}
          placeholder={placeholder}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          wrap="off"
          onChange={(event) => {
            const isComposing = "isComposing" in event.nativeEvent && event.nativeEvent.isComposing === true;
            if (isComposing) onCompose(event.target.value);
            else commit(event.target);
          }}
          onCompositionEnd={(event) => commit(event.currentTarget)}
          onKeyDown={keepIndent}
          onPaste={(event) => {
            const image = onImage && firstImage(event.clipboardData.files);
            if (!image) return;
            event.preventDefault();
            onImage(image);
          }}
          onDragOver={(event) => {
            if (onImage && event.dataTransfer.types.includes(DRAGGED_FILES)) event.preventDefault();
          }}
          onDrop={(event) => {
            const image = onImage && firstImage(event.dataTransfer.files);
            if (!image) return;
            event.preventDefault();
            onImage(image);
          }}
          onSelect={reportCursor}
          onClick={reportCursor}
          className="absolute inset-0 h-full w-full resize-none overflow-hidden bg-transparent py-3 pr-6 pl-15 font-mono text-sm leading-6 whitespace-pre text-transparent caret-fg outline-none selection:bg-info-subtle placeholder:text-fg-subtle"
        />
      </div>
    </div>
  );
}
