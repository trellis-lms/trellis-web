export type RichAttribute = string | number | boolean | null | number[];
export type RichMark = { type: string; attrs?: Record<string, RichAttribute> };
export type RichNode = {
  type: string;
  text?: string;
  attrs?: Record<string, RichAttribute>;
  marks?: RichMark[];
  content?: RichNode[];
};
export type RichDocument = { type: "doc"; content: RichNode[] };
export type RichAsset = { id: string; title: string; src: string; available: boolean };
export const RICH_LABEL_KEYS = [
  "visual",
  "preview",
  "source",
  "applySource",
  "sourceNote",
  "invalidSource",
  "empty",
  "unavailableAsset",
  "tools",
  "paragraph",
  "heading2",
  "heading3",
  "bold",
  "italic",
  "underline",
  "strike",
  "bulletList",
  "orderedList",
  "blockquote",
  "code",
  "codeBlock",
  "undo",
  "redo",
  "link",
  "unlink",
  "url",
  "apply",
  "cancel",
  "image",
  "editImage",
  "removeImage",
  "imageAlign",
  "imageSize",
  "alignLeft",
  "alignCenter",
  "alignRight",
  "sizeSmall",
  "sizeMedium",
  "sizeFull",
  "asset",
  "alt",
  "table",
  "addRow",
  "deleteRow",
  "deleteTable",
  "expand",
  "collapse",
  "readOnly",
  "loading",
] as const;
export type RichLabels = Record<(typeof RICH_LABEL_KEYS)[number], string>;
export type RichTextEditorProps = {
  size?: "sm" | "md";
  id: string;
  label: string;
  value: RichDocument;
  onChange: (value: RichDocument) => void;
  labels: RichLabels;
  assets?: readonly RichAsset[];
  isReadOnly?: boolean;
  isDisabled?: boolean;
  className?: string;
};
