/**
 * Pictures in an exam's text. A pasted picture becomes a short Markdown-style tag in the text,
 * `![hình 1](img:k3f9a2)`, that names the stored file and carries a caption for screen readers.
 * The text stays plain, so the parser, the question bank and copy-paste between exams carry
 * pictures without knowing about them; only the screens that draw the text resolve the tag.
 */
export type ImagePart = { kind: "text"; text: string } | { kind: "image"; id: string; alt: string };

export const EXAM_IMAGE_SCHEME = "img:";
/** Ids are short lowercase letters and digits, so a tag never contains "A." and reads as a choice. */
const IMAGE_ONLY = /^(?:!\[[^\]\n]*\]\(img:[a-z0-9]{4,32}\)\s*)+$/;
export const isImageOnlyLine = (line: string) => IMAGE_ONLY.test(line);
const IMAGE_TAG = /!\[([^\]\n]*)\]\(img:([a-z0-9]{4,32})\)/g;

export const examImageTag = (id: string, alt: string): string =>
  `![${alt.replace(/[[\]\n]/g, "")}](${EXAM_IMAGE_SCHEME}${id})`;

/** How many pictures a text already holds, to number the next caption. */
export const countExamImages = (text: string): number => [...text.matchAll(IMAGE_TAG)].length;

export function splitImages(text: string): ImagePart[] {
  const parts: ImagePart[] = [];
  let cursor = 0;
  for (const match of text.matchAll(IMAGE_TAG)) {
    const at = match.index;
    if (at > cursor) parts.push({ kind: "text", text: text.slice(cursor, at) });
    parts.push({ kind: "image", alt: match[1] ?? "", id: match[2] ?? "" });
    cursor = at + match[0].length;
  }
  if (cursor < text.length) parts.push({ kind: "text", text: text.slice(cursor) });
  return parts;
}
