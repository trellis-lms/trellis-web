import type { RichDocument, RichNode, RichMark } from "./richText.types";
export const RICH_IMAGE_ALIGN = { LEFT: "left", CENTER: "center", RIGHT: "right" } as const;
export const RICH_IMAGE_SIZE = { SMALL: "small", MEDIUM: "medium", FULL: "full" } as const;
export function richImageClasses(align: unknown, size: unknown): string {
  return [
    size === RICH_IMAGE_SIZE.SMALL ? "w-1/2" : size === RICH_IMAGE_SIZE.MEDIUM ? "w-3/4" : "w-full",
    align === RICH_IMAGE_ALIGN.RIGHT
      ? "ml-auto mr-0"
      : align === RICH_IMAGE_ALIGN.CENTER
        ? "mx-auto"
        : "ml-0 mr-auto",
  ].join(" ");
}
export const RICH_LIMITS = { DEPTH: 16, NODES: 2000, CHARACTERS: 50000, URL: 2048, SPAN: 12 } as const;
export const RICH_NODE = {
  DOC: "doc",
  TEXT: "text",
  PARAGRAPH: "paragraph",
  HEADING: "heading",
  ASSET: "learningAsset",
  TABLE: "table",
  ROW: "tableRow",
  CELL: "tableCell",
  HEADER: "tableHeader",
  BREAK: "hardBreak",
  RULE: "horizontalRule",
  QUOTE: "blockquote",
  BULLETS: "bulletList",
  ORDERED: "orderedList",
  ITEM: "listItem",
  CODE: "codeBlock",
} as const;
const BLOCKS = new Set<string>([
  RICH_NODE.PARAGRAPH,
  RICH_NODE.HEADING,
  RICH_NODE.QUOTE,
  RICH_NODE.BULLETS,
  RICH_NODE.ORDERED,
  RICH_NODE.CODE,
  RICH_NODE.RULE,
  RICH_NODE.TABLE,
  RICH_NODE.ASSET,
]);
const INLINE = new Set<string>([RICH_NODE.TEXT, RICH_NODE.BREAK]);
const MARKS = new Set(["bold", "italic", "underline", "strike", "code", "link"]);
const RECORD = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === "object" && !Array.isArray(value));
export function safeRichLink(value: string): boolean {
  if (
    !value ||
    value.length > RICH_LIMITS.URL ||
    Array.from(value).some((character) => character.charCodeAt(0) <= 32 || character.charCodeAt(0) === 127)
  )
    return false;
  try {
    const url = new URL(value);
    return (
      ["https:", "http:"].includes(url.protocol) && Boolean(url.hostname) && !url.username && !url.password
    );
  } catch {
    return false;
  }
}
function validMark(mark: unknown): mark is RichMark {
  if (
    !RECORD(mark) ||
    typeof mark.type !== "string" ||
    !MARKS.has(mark.type) ||
    Object.keys(mark).some((key) => !["type", "attrs"].includes(key))
  )
    return false;
  if (mark.type !== "link")
    return !mark.attrs || (RECORD(mark.attrs) && Object.keys(mark.attrs).length === 0);
  const attrs = mark.attrs;
  return (
    RECORD(attrs) &&
    typeof attrs.href === "string" &&
    safeRichLink(attrs.href) &&
    Object.keys(attrs).every((key) => ["href", "target", "rel", "class", "title"].includes(key)) &&
    (!attrs.target || attrs.target === "_blank") &&
    !attrs.class &&
    (!attrs.rel || attrs.rel === "noopener noreferrer nofollow") &&
    (!attrs.title || typeof attrs.title === "string")
  );
}
/** Validate the complete tree before either the editor or the lightweight renderer sees it. */
export function isRichDocument(value: unknown, assetIds?: readonly string[]): value is RichDocument {
  let count = 0,
    characters = 0;
  function visit(node: unknown, parent: string, depth: number): boolean {
    if (
      ++count > RICH_LIMITS.NODES ||
      depth > RICH_LIMITS.DEPTH ||
      !RECORD(node) ||
      typeof node.type !== "string"
    )
      return false;
    if (Object.keys(node).some((key) => !["type", "text", "attrs", "marks", "content"].includes(key)))
      return false;
    const type = node.type;
    const allowed =
      parent === RICH_NODE.DOC ||
      [RICH_NODE.QUOTE, RICH_NODE.ITEM, RICH_NODE.CELL, RICH_NODE.HEADER].includes(
        parent as typeof RICH_NODE.QUOTE,
      )
        ? BLOCKS
        : [RICH_NODE.PARAGRAPH, RICH_NODE.HEADING].includes(parent as typeof RICH_NODE.PARAGRAPH)
          ? INLINE
          : parent === RICH_NODE.CODE
            ? new Set([RICH_NODE.TEXT])
            : [RICH_NODE.BULLETS, RICH_NODE.ORDERED].includes(parent as typeof RICH_NODE.BULLETS)
              ? new Set([RICH_NODE.ITEM])
              : parent === RICH_NODE.TABLE
                ? new Set([RICH_NODE.ROW])
                : parent === RICH_NODE.ROW
                  ? new Set([RICH_NODE.CELL, RICH_NODE.HEADER])
                  : new Set<string>();
    if (!allowed.has(type)) return false;
    if (node.text !== undefined && (type !== RICH_NODE.TEXT || typeof node.text !== "string")) return false;
    if (type === RICH_NODE.TEXT) {
      if (typeof node.text !== "string" || !node.text.length) return false;
      characters += node.text.length;
    }
    if (characters > RICH_LIMITS.CHARACTERS) return false;
    if (
      node.marks !== undefined &&
      (!INLINE.has(type) || !Array.isArray(node.marks) || !node.marks.every(validMark))
    )
      return false;
    const attrs = node.attrs ?? {};
    if (!RECORD(attrs)) return false;
    const keys = Object.keys(attrs);
    if (type === RICH_NODE.HEADING) {
      if (keys.some((key) => key !== "level") || ![2, 3].includes(Number(attrs.level))) return false;
    } else if (type === RICH_NODE.ORDERED) {
      if (
        keys.some((key) => !["start", "type"].includes(key)) ||
        (attrs.start !== undefined && (!Number.isInteger(attrs.start) || Number(attrs.start) < 1)) ||
        (attrs.type !== undefined && attrs.type !== null)
      )
        return false;
    } else if (type === RICH_NODE.CODE) {
      if (
        keys.some((key) => key !== "language") ||
        (attrs.language !== undefined && attrs.language !== null && attrs.language !== "plaintext")
      )
        return false;
    } else if (type === RICH_NODE.ASSET) {
      if (
        keys.some((key) => !["assetId", "alt", "align", "size"].includes(key)) ||
        typeof attrs.assetId !== "string" ||
        (attrs.align !== undefined &&
          !Object.values<string>(RICH_IMAGE_ALIGN).includes(String(attrs.align))) ||
        (attrs.size !== undefined && !Object.values<string>(RICH_IMAGE_SIZE).includes(String(attrs.size))) ||
        typeof attrs.alt !== "string" ||
        !attrs.alt.trim() ||
        (assetIds && !assetIds.includes(attrs.assetId))
      )
        return false;
    } else if ([RICH_NODE.CELL, RICH_NODE.HEADER].includes(type as typeof RICH_NODE.CELL)) {
      if (
        keys.some((key) => !["colspan", "rowspan", "colwidth", "align"].includes(key)) ||
        [attrs.colspan ?? 1, attrs.rowspan ?? 1].some(
          (span) => !Number.isInteger(span) || Number(span) < 1 || Number(span) > RICH_LIMITS.SPAN,
        ) ||
        (attrs.colwidth !== undefined && attrs.colwidth !== null) ||
        (attrs.align !== undefined && attrs.align !== null)
      )
        return false;
    } else if (keys.length) return false;
    if (
      node.content !== undefined &&
      (!Array.isArray(node.content) || !node.content.every((child) => visit(child, type, depth + 1)))
    )
      return false;
    if (
      [RICH_NODE.TEXT, RICH_NODE.BREAK, RICH_NODE.RULE, RICH_NODE.ASSET].includes(
        type as typeof RICH_NODE.TEXT,
      ) &&
      node.content !== undefined
    )
      return false;
    if (
      [
        RICH_NODE.TABLE,
        RICH_NODE.ROW,
        RICH_NODE.CELL,
        RICH_NODE.HEADER,
        RICH_NODE.BULLETS,
        RICH_NODE.ORDERED,
        RICH_NODE.ITEM,
        RICH_NODE.QUOTE,
      ].includes(type as typeof RICH_NODE.TABLE) &&
      (!Array.isArray(node.content) || !node.content.length)
    )
      return false;
    return true;
  }
  return (
    RECORD(value) &&
    value.type === RICH_NODE.DOC &&
    Object.keys(value).every((key) => ["type", "content"].includes(key)) &&
    Array.isArray(value.content) &&
    value.content.every((node) => visit(node, RICH_NODE.DOC, 0))
  );
}
export function richTextPlain(document: RichDocument): string {
  function text(node: RichNode): string {
    return (
      node.text ??
      (node.type === RICH_NODE.ASSET
        ? String(node.attrs?.alt ?? "")
        : (node.content ?? []).map(text).join(INLINE.has(node.type) ? "" : " "))
    );
  }
  return document.content.map(text).join("\n").trim();
}
export function richTextFromPlain(text: string): RichDocument {
  return {
    type: RICH_NODE.DOC,
    content: text.split("\n").map((line) => ({
      type: RICH_NODE.PARAGRAPH,
      ...(line ? { content: [{ type: RICH_NODE.TEXT, text: line }] } : {}),
    })),
  };
}
export function richAssetIds(document: RichDocument): string[] {
  return document.content.flatMap(function ids(node): string[] {
    return node.type === RICH_NODE.ASSET ? [String(node.attrs?.assetId)] : (node.content ?? []).flatMap(ids);
  });
}
