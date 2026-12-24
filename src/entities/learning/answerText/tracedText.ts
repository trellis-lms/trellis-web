/**
 * A text being rewritten that remembers where each of its characters came from, so a match found on
 * the rewritten text can be shown on the original. `from[i]` and `to[i]` are the source range of the
 * UTF-16 unit `value[i]`.
 */
export type TracedText = { value: string; from: number[]; to: number[] };

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/**
 * Full and half width, composed and decomposed accents and capitals made one. Done cluster by cluster:
 * a base letter and its marks are what normalization joins.
 */
export function traceText(source: string): TracedText {
  const traced: TracedText = { value: "", from: [], to: [] };
  for (const { segment, index } of graphemes.segment(source)) {
    append(traced, segment.normalize("NFKC").toLowerCase().normalize("NFC"), index, index + segment.length);
  }
  return traced;
}

function append(traced: TracedText, value: string, from: number, to: number): void {
  traced.value += value;
  for (let i = 0; i < value.length; i += 1) {
    traced.from.push(from);
    traced.to.push(to);
  }
}

function copy(target: TracedText, source: TracedText, start: number, end: number): void {
  target.value += source.value.slice(start, end);
  for (let i = start; i < end; i += 1) {
    target.from.push(source.from[i] ?? 0);
    target.to.push(source.to[i] ?? 0);
  }
}

/** `String.replace` for a global pattern. A replacement stands for the whole source range it replaced. */
export function rewrite(
  text: TracedText,
  pattern: RegExp,
  replace: string | ((match: string, offset: number, value: string) => string),
): TracedText {
  const result: TracedText = { value: "", from: [], to: [] };
  let done = 0;
  for (const found of text.value.matchAll(pattern)) {
    const [match] = found;
    const next = typeof replace === "string" ? replace : replace(match, found.index, text.value);
    if (next === match) continue;
    const end = found.index + match.length;
    copy(result, text, done, found.index);
    append(result, next, text.from[found.index] ?? 0, text.to[end - 1] ?? 0);
    done = end;
  }
  copy(result, text, done, text.value.length);
  return result;
}
