/**
 * Pictures in an exam's text. A pasted picture becomes a short Markdown-style tag in the text,
 * `![hình 1](img:local-k3f9a2x1)`, that names the picture and carries a caption for screen readers.
 * A picture pasted but not saved yet is `local-…`, kept in this browser; saving uploads it and the
 * tag then names the stored picture.
 * The text stays plain, so the parser, the question bank and copy-paste between exams carry
 * pictures without knowing about them; only the screens that draw the text resolve the tag.
 */
export type ImagePart = { kind: "text"; text: string } | { kind: "image"; id: string; alt: string };

export const EXAM_IMAGE_SCHEME = "img:";
/** Refs are lowercase letters, digits and dashes, so a tag never contains "A." and reads as a choice. */
const IMAGE_ONLY = /^(?:!\[[^\]\n]*\]\(img:[a-z0-9-]{1,64}\)\s*)+$/;
export const isImageOnlyLine = (line: string) => IMAGE_ONLY.test(line);
const IMAGE_TAG = /!\[([^\]\n]*)\]\(img:([a-z0-9-]{1,64})\)/g;

/** The prefix of a picture that lives only in this browser until the exam is saved. */
export const LOCAL_IMAGE_PREFIX = "local-";
export const isLocalImage = (id: string) => id.startsWith(LOCAL_IMAGE_PREFIX);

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

/** The distinct pictures a text names, in the order they first appear. */
export const examImageIds = (text: string): string[] => [
  ...new Set([...text.matchAll(IMAGE_TAG)].map((match) => match[2] ?? "")),
];

/** The text with every tag naming a key of `refs` pointed at its value; captions stay. */
export const replaceExamImages = (text: string, refs: ReadonlyMap<string, string>): string =>
  text.replace(IMAGE_TAG, (tag: string, alt: string, id: string) => {
    const next = refs.get(id);
    return next ? examImageTag(next, alt) : tag;
  });
