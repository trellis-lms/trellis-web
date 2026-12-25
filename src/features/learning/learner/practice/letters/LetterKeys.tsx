"use client";

import { useRef, useState, type FocusEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { baseLanguageOf } from "@/entities/learning/answerText/answerText.constants";
import { LETTER_KEYS, MAX_OPEN_KEYS } from "./letterKeys.constants";

type TextField = HTMLInputElement | HTMLTextAreaElement;

const FIELDS = "input, textarea";
const isTextField = (target: EventTarget): target is TextField =>
  target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;

/** Types at the caret as a keyboard would, so the field's own change handler sees it. */
function typeInto(field: TextField, letter: string) {
  field.focus();
  const start = field.selectionStart ?? field.value.length;
  field.setRangeText(letter, start, field.selectionEnd ?? start, "end");
  field.dispatchEvent(new Event("input", { bubbles: true }));
}

type Props = {
  language: string;
  /** Nothing can be typed any more, so there is nothing for the keys to do. */
  isHidden?: boolean;
  /** The answer fields; a key types into the one used last. */
  children: ReactNode;
};

/**
 * Answer fields with keys under them for the letters of the language that are missing from most
 * keyboards. A language that needs none shows its fields only.
 */
export function LetterKeys({ language, isHidden = false, children }: Props) {
  const t = useTranslations("videoPractice.letters");
  const letters = LETTER_KEYS[baseLanguageOf(language)] ?? [];
  const isFoldable = letters.length > MAX_OPEN_KEYS;
  const [isOpen, setOpen] = useState(!isFoldable);
  const fields = useRef<HTMLDivElement>(null);
  const lastField = useRef<TextField>(null);

  function type(letter: string) {
    const used = lastField.current;
    const field = used?.isConnected ? used : fields.current?.querySelector<TextField>(FIELDS);
    if (field && !field.readOnly && !field.disabled) typeInto(field, letter);
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div
        ref={fields}
        onFocusCapture={(event: FocusEvent) => {
          if (isTextField(event.target)) lastField.current = event.target;
        }}
      >
        {children}
      </div>
      {letters.length === 0 || isHidden ? null : (
        <div className="flex flex-col items-start gap-2">
          {isFoldable ? (
            <Button
              variant="ghost"
              size="sm"
              label={isOpen ? t("hide") : t("show")}
              aria-expanded={isOpen}
              onClick={() => setOpen(!isOpen)}
            />
          ) : null}
          {isOpen ? (
            <div role="group" aria-label={t("label")} lang={language} className="flex flex-wrap gap-1.5">
              {letters.map((letter) => (
                <Button
                  key={letter}
                  variant="secondary"
                  className="min-w-10"
                  label={letter}
                  // The field keeps the focus, so a phone's keyboard does not close at each letter.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => type(letter)}
                />
              ))}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
