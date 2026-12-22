/** A run of an exam's text: plain words, or a formula written in LaTeX between dollar signs. */
export type MathPart = { kind: "text"; text: string } | { kind: "math"; tex: string };

const DOLLAR = "$";
const ESCAPED_DOLLAR = "\\$";
const DIGIT = /\d/;

/** Cheap check so text with no formula never loads the renderer. */
export function hasMath(text: string): boolean {
  return splitMath(text).some((part) => part.kind === "math");
}

/**
 * Splits text on `$$…$$` and `$…$`. Prices must survive ("$5 and $10"), so, as Pandoc does, a single
 * `$` opens only before a non-space and closes only after a non-space and not before a digit;
 * `\$` is always a literal dollar. An unclosed formula stays plain text, so typing never breaks the preview.
 */
export function splitMath(text: string): MathPart[] {
  const parts: MathPart[] = [];
  let plain = "";
  let index = 0;
  const flush = () => {
    if (plain) parts.push({ kind: "text", text: plain });
    plain = "";
  };
  while (index < text.length) {
    if (text.startsWith(ESCAPED_DOLLAR, index)) {
      plain += DOLLAR;
      index += ESCAPED_DOLLAR.length;
      continue;
    }
    if (text[index] !== DOLLAR) {
      plain += text[index];
      index += 1;
      continue;
    }
    const isDouble = text[index + 1] === DOLLAR;
    const close = isDouble ? closeDouble(text, index + 2) : closeSingle(text, index + 1);
    if (close === -1) {
      plain += isDouble ? DOLLAR + DOLLAR : DOLLAR;
      index += isDouble ? 2 : 1;
      continue;
    }
    const tex = text.slice(index + (isDouble ? 2 : 1), close).trim();
    flush();
    if (tex) parts.push({ kind: "math", tex });
    index = close + (isDouble ? 2 : 1);
  }
  flush();
  return parts;
}

function closeDouble(text: string, from: number): number {
  return text.indexOf(DOLLAR + DOLLAR, from);
}

function closeSingle(text: string, from: number): number {
  const first = text[from];
  if (first === undefined || first === " " || first === DOLLAR) return -1;
  for (let index = from; index < text.length; index += 1) {
    if (text[index] === "\\") {
      index += 1;
      continue;
    }
    if (text[index] !== DOLLAR) continue;
    const before = text[index - 1];
    const after = text[index + 1];
    if (before !== " " && !(after !== undefined && DIGIT.test(after))) return index;
  }
  return -1;
}
