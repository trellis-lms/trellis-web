"use client";
import { useEffect, useMemo, useState } from "react";
import { Node, type Editor } from "@tiptap/core";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TableKit } from "@tiptap/extension-table";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Bold, Italic, Underline, Maximize, Link2 } from "../icons/lucide";
import { cn } from "../lib/cn";
import {
  isRichDocument,
  safeRichLink,
  richImageClasses,
  RICH_IMAGE_ALIGN,
  RICH_IMAGE_SIZE,
  RICH_NODE as N,
} from "./richText.document";
import { RichTextRenderer } from "./RichTextRenderer";
import type { RichTextEditorProps, RichAsset } from "./richText.types";
const LINK_MARK = "link";
const MENU_SECTION = "section" as const;
const MENU_BUTTON = { variant: "ghost", size: "sm" } as const;
const LINK_OPTIONS = { target: "_blank", rel: "noopener noreferrer nofollow" };
const NO_ASSETS: readonly RichAsset[] = [];
const EDITOR_CLASSES =
  "prose prose-tokens min-w-0 max-w-none break-words [&_.tiptap]:p-4 [&_.tiptap]:outline-none [&_img]:h-auto [&_img]:max-w-full [&_pre]:overflow-x-auto [&_table]:w-full [&_table]:table-fixed [&_td]:border [&_td]:border-border [&_td]:p-2 [&_th]:border [&_th]:border-border [&_th]:p-2";
export function RichTextEditorImpl({
  id,
  label,
  value,
  onChange,
  labels,
  assets = NO_ASSETS,
  isReadOnly = false,
  isDisabled = false,
  className,
  size = "md",
}: RichTextEditorProps) {
  const [preview, setPreview] = useState(false),
    [expanded, setExpanded] = useState(false),
    [code, setCode] = useState<string | null>(null),
    [sourceError, setSourceError] = useState(false),
    [link, setLink] = useState<string | null>(null),
    [linkError, setLinkError] = useState(false),
    [image, setImage] = useState(false),
    [editingImage, setEditingImage] = useState(false),
    [imageAlign, setImageAlign] = useState<string>(RICH_IMAGE_ALIGN.LEFT),
    [imageSize, setImageSize] = useState<string>(RICH_IMAGE_SIZE.FULL),
    [assetId, setAssetId] = useState(""),
    [alt, setAlt] = useState("");
  const locked = isReadOnly || isDisabled;
  const extensions = useMemo(
    () => [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: {
          openOnClick: false,
          autolink: false,
          isAllowedUri: (url) => safeRichLink(url),
        },
        trailingNode: false,
      }),
      TableKit.configure({ table: { resizable: false } }),
      Node.create({
        name: N.ASSET,
        group: "block",
        atom: true,
        addAttributes() {
          return {
            assetId: { default: null },
            alt: { default: "" },
            align: { default: RICH_IMAGE_ALIGN.LEFT },
            size: { default: RICH_IMAGE_SIZE.FULL },
          };
        },
        parseHTML() {
          return [];
        },
        renderHTML({ node }) {
          const asset = assets.find((item) => item.id === node.attrs.assetId && item.available);
          return asset
            ? [
                "figure",
                { contenteditable: "false", class: richImageClasses(node.attrs.align, node.attrs.size) },
                ["img", { src: asset.src, alt: String(node.attrs.alt) }],
                ["figcaption", {}, String(node.attrs.alt)],
              ]
            : ["p", {}, labels.unavailableAsset];
        },
      }),
    ],
    [assets, labels.unavailableAsset],
  );
  const editor = useEditor({
    extensions,
    content: value,
    immediatelyRender: false,
    editable: !locked,
    editorProps: { attributes: { role: "textbox", "aria-multiline": "true", "aria-label": label, id } },
    onUpdate: ({ editor: current }) => {
      const next: unknown = current.getJSON();
      if (
        isRichDocument(
          next,
          assets.map((item) => item.id),
        )
      )
        onChange(next);
    },
  });
  const active = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      image: current?.isActive(N.ASSET) ?? false,
      bold: current?.isActive("bold") ?? false,
      italic: current?.isActive("italic") ?? false,
      underline: current?.isActive("underline") ?? false,
      undo: current?.can().undo() ?? false,
      redo: current?.can().redo() ?? false,
    }),
  });
  // The editor is an external stateful surface; only reconcile a genuinely different document.
  useEffect(() => {
    if (editor && JSON.stringify(editor.getJSON()) !== JSON.stringify(value))
      editor.commands.setContent(value, { emitUpdate: false });
  }, [editor, value]);
  useEffect(() => {
    editor?.setEditable(!locked);
  }, [editor, locked]);
  if (!editor) return <Skeleton className="h-64 w-full rounded-control" />;
  const command = (run: (current: Editor) => void) => () => {
    if (!locked) run(editor);
  };
  function applySource() {
    if (code === null || locked) return;
    try {
      const parsed: unknown = JSON.parse(code);
      if (
        !isRichDocument(
          parsed,
          assets.map((item) => item.id),
        )
      )
        throw new Error();
      editor?.schema.nodeFromJSON(parsed).check();
      editor?.commands.setContent(parsed, { errorOnInvalidContent: true });
      setCode(null);
      setSourceError(false);
    } catch {
      setSourceError(true);
    }
  }
  function openImage(edit: boolean) {
    if (locked) return;
    const attrs = edit ? editor?.getAttributes(N.ASSET) : {};
    setEditingImage(edit);
    setAssetId(String(attrs?.assetId ?? assets.find((item) => item.available)?.id ?? ""));
    setAlt(String(attrs?.alt ?? ""));
    setImageAlign(String(attrs?.align ?? RICH_IMAGE_ALIGN.LEFT));
    setImageSize(String(attrs?.size ?? RICH_IMAGE_SIZE.FULL));
    setImage(true);
  }
  const surface = (
    <section
      aria-label={label}
      className={cn("min-w-0 overflow-hidden rounded-control border border-border bg-surface", className)}
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-canvas p-3">
        <p className="text-sm font-medium">{label}</p>
        <div className="flex flex-wrap gap-1">
          <Button
            size="sm"
            variant={preview ? "ghost" : "secondary"}
            label={labels.visual}
            onClick={() => setPreview(false)}
          />
          <Button
            size="sm"
            variant={preview ? "secondary" : "ghost"}
            label={labels.preview}
            onClick={() => setPreview(true)}
          />
          <Button
            size="sm"
            variant="ghost"
            label={labels.source}
            isDisabled={locked}
            onClick={() => {
              setCode(JSON.stringify(editor.getJSON(), null, 2));
              setSourceError(false);
            }}
          />
          <Button
            size="sm"
            variant="ghost"
            isIconOnly
            icon={<Icon icon={Maximize} size="sm" />}
            label={expanded ? labels.collapse : labels.expand}
            onClick={() => setExpanded(!expanded)}
          />
        </div>
      </header>
      {locked ? (
        <p className="border-b border-border bg-info-subtle px-4 py-2 text-xs text-fg-muted">
          {labels.readOnly}
        </p>
      ) : null}
      {!preview && !locked ? (
        <div
          role="toolbar"
          aria-label={labels.tools}
          className="flex flex-wrap items-center gap-1 border-b border-border bg-canvas p-2"
        >
          <Button
            size="sm"
            variant={active?.bold ? "secondary" : "ghost"}
            isIconOnly
            label={labels.bold}
            aria-pressed={active?.bold}
            icon={<Icon icon={Bold} size="sm" />}
            onClick={command((current) => {
              current.chain().focus().toggleBold().run();
            })}
          />
          <Button
            size="sm"
            variant={active?.italic ? "secondary" : "ghost"}
            isIconOnly
            label={labels.italic}
            aria-pressed={active?.italic}
            icon={<Icon icon={Italic} size="sm" />}
            onClick={command((current) => {
              current.chain().focus().toggleItalic().run();
            })}
          />
          <Button
            size="sm"
            variant={active?.underline ? "secondary" : "ghost"}
            isIconOnly
            label={labels.underline}
            aria-pressed={active?.underline}
            icon={<Icon icon={Underline} size="sm" />}
            onClick={command((current) => {
              current.chain().focus().toggleUnderline().run();
            })}
          />
          <Button
            size="sm"
            variant="ghost"
            isIconOnly
            label={labels.link}
            icon={<Icon icon={Link2} size="sm" />}
            onClick={() => {
              setLink(String(editor.getAttributes(LINK_MARK).href ?? ""));
              setLinkError(false);
            }}
          />
          <DropdownMenu
            presentation="adaptive"
            button={{ label: labels.tools, ...MENU_BUTTON }}
            items={[
              {
                type: MENU_SECTION,
                title: labels.paragraph,
                items: [
                  {
                    label: labels.paragraph,
                    onClick: command((current) => {
                      current.chain().focus().setParagraph().run();
                    }),
                  },
                  {
                    label: labels.heading2,
                    onClick: command((current) => {
                      current.chain().focus().toggleHeading({ level: 2 }).run();
                    }),
                  },
                  {
                    label: labels.heading3,
                    onClick: command((current) => {
                      current.chain().focus().toggleHeading({ level: 3 }).run();
                    }),
                  },
                  {
                    label: labels.strike,
                    onClick: command((current) => {
                      current.chain().focus().toggleStrike().run();
                    }),
                  },
                ],
              },
              {
                type: MENU_SECTION,
                title: labels.tools,
                items: [
                  {
                    label: labels.bulletList,
                    onClick: command((current) => {
                      current.chain().focus().toggleBulletList().run();
                    }),
                  },
                  {
                    label: labels.orderedList,
                    onClick: command((current) => {
                      current.chain().focus().toggleOrderedList().run();
                    }),
                  },
                  {
                    label: labels.blockquote,
                    onClick: command((current) => {
                      current.chain().focus().toggleBlockquote().run();
                    }),
                  },
                  {
                    label: labels.code,
                    onClick: command((current) => {
                      current.chain().focus().toggleCode().run();
                    }),
                  },
                  {
                    label: labels.codeBlock,
                    onClick: command((current) => {
                      current.chain().focus().toggleCodeBlock().run();
                    }),
                  },
                ],
              },
              {
                type: MENU_SECTION,
                title: labels.table,
                items: [
                  {
                    label: labels.table,
                    onClick: command((current) => {
                      current.chain().focus().insertTable({ rows: 2, cols: 2, withHeaderRow: true }).run();
                    }),
                  },
                  {
                    label: labels.addRow,
                    isDisabled: !editor.isActive(N.TABLE),
                    onClick: command((current) => {
                      current.chain().focus().addRowAfter().run();
                    }),
                  },
                  {
                    label: labels.deleteRow,
                    isDisabled: !editor.isActive(N.TABLE),
                    onClick: command((current) => {
                      current.chain().focus().deleteRow().run();
                    }),
                  },
                  {
                    label: labels.deleteTable,
                    isDisabled: !editor.isActive(N.TABLE),
                    onClick: command((current) => {
                      current.chain().focus().deleteTable().run();
                    }),
                  },
                ],
              },
              {
                label: labels.image,
                isDisabled: !assets.some((item) => item.available),
                onClick: () => openImage(false),
              },
              {
                label: labels.editImage,
                isDisabled: !active?.image,
                onClick: () => openImage(true),
              },
              {
                label: labels.unlink,
                isDisabled: !editor.isActive(LINK_MARK),
                onClick: command((current) => {
                  current.chain().focus().unsetLink().run();
                }),
              },
            ]}
          />
          {active?.image ? (
            <Button size="sm" variant="secondary" label={labels.editImage} onClick={() => openImage(true)} />
          ) : null}
          <Button
            size="sm"
            variant="ghost"
            label={labels.undo}
            isDisabled={!active?.undo}
            onClick={command((current) => {
              current.chain().focus().undo().run();
            })}
          />
          <Button
            size="sm"
            variant="ghost"
            label={labels.redo}
            isDisabled={!active?.redo}
            onClick={command((current) => {
              current.chain().focus().redo().run();
            })}
          />
        </div>
      ) : null}
      {preview ? (
        <div className={cn("p-4", size === "sm" ? "min-h-32" : "min-h-48")}>
          {value.content.every((node) => node.type === N.PARAGRAPH && !node.content?.length) ? (
            <p className="text-sm text-fg-muted">{labels.empty}</p>
          ) : (
            <RichTextRenderer
              value={value}
              assets={assets}
              unavailableLabel={labels.unavailableAsset}
              tableLabel={labels.table}
              className={size === "sm" ? "min-h-32" : "min-h-48"}
            />
          )}
        </div>
      ) : (
        <EditorContent
          editor={editor}
          className={cn(
            EDITOR_CLASSES,
            expanded
              ? "[&_.tiptap]:min-h-96"
              : size === "sm"
                ? "[&_.tiptap]:min-h-32"
                : "[&_.tiptap]:min-h-48",
          )}
        />
      )}
    </section>
  );
  return (
    <>
      {expanded ? (
        <Dialog isOpen variant="fullscreen" purpose="form" onOpenChange={setExpanded}>
          <DialogHeader title={label} onOpenChange={setExpanded} />
          <div className="min-w-0 overflow-y-auto p-4">{surface}</div>
        </Dialog>
      ) : (
        surface
      )}
      <Dialog
        isOpen={code !== null}
        purpose="form"
        onOpenChange={(open) => {
          if (!open) setCode(null);
        }}
      >
        <DialogHeader title={labels.source} />
        <div className="space-y-4 p-5">
          <p className="text-sm leading-relaxed text-fg-muted">{labels.sourceNote}</p>
          <TextArea label={labels.source} value={code ?? ""} onChange={setCode} rows={12} />
          {sourceError ? (
            <p role="alert" className="text-sm text-danger">
              {labels.invalidSource}
            </p>
          ) : null}
          <div className="flex flex-wrap justify-end gap-2">
            <Button size="sm" variant="secondary" label={labels.cancel} onClick={() => setCode(null)} />
            <Button
              size="sm"
              variant="primary"
              label={labels.applySource}
              isDisabled={locked}
              onClick={applySource}
            />
          </div>
        </div>
      </Dialog>
      <Dialog
        isOpen={link !== null}
        purpose="form"
        onOpenChange={(open) => {
          if (!open) setLink(null);
        }}
      >
        <DialogHeader title={labels.link} />
        <div className="space-y-4 p-5">
          <TextInput label={labels.url} value={link ?? ""} onChange={setLink} />
          {linkError ? (
            <p role="alert" className="text-sm text-danger">
              {labels.invalidSource}
            </p>
          ) : null}
          <div className="flex flex-wrap justify-end gap-2">
            <Button size="sm" variant="secondary" label={labels.cancel} onClick={() => setLink(null)} />
            <Button
              size="sm"
              variant="primary"
              label={labels.apply}
              isDisabled={locked}
              onClick={() => {
                if (link === null || !safeRichLink(link)) {
                  setLinkError(true);
                  return;
                }
                editor
                  .chain()
                  .focus()
                  .extendMarkRange(LINK_MARK)
                  .setLink({ href: link, ...LINK_OPTIONS })
                  .run();
                setLink(null);
              }}
            />
          </div>
        </div>
      </Dialog>
      <Dialog isOpen={image} purpose="form" onOpenChange={setImage}>
        <DialogHeader title={editingImage ? labels.editImage : labels.image} />
        <div className="space-y-4 p-5">
          <Selector
            label={labels.asset}
            value={assetId}
            onChange={setAssetId}
            options={assets
              .filter((item) => item.available)
              .map((item) => ({ value: item.id, label: item.title }))}
          />
          <TextInput label={labels.alt} value={alt} onChange={setAlt} isRequired />
          <Selector
            label={labels.imageAlign}
            value={imageAlign}
            onChange={setImageAlign}
            options={[
              { value: RICH_IMAGE_ALIGN.LEFT, label: labels.alignLeft },
              { value: RICH_IMAGE_ALIGN.CENTER, label: labels.alignCenter },
              { value: RICH_IMAGE_ALIGN.RIGHT, label: labels.alignRight },
            ]}
          />
          <Selector
            label={labels.imageSize}
            value={imageSize}
            onChange={setImageSize}
            options={[
              { value: RICH_IMAGE_SIZE.SMALL, label: labels.sizeSmall },
              { value: RICH_IMAGE_SIZE.MEDIUM, label: labels.sizeMedium },
              { value: RICH_IMAGE_SIZE.FULL, label: labels.sizeFull },
            ]}
          />
          <div className="flex flex-wrap justify-end gap-2">
            {editingImage ? (
              <Button
                size="sm"
                variant="ghost"
                label={labels.removeImage}
                isDisabled={locked}
                onClick={() => {
                  if (!locked) editor.chain().focus().deleteSelection().run();
                  setImage(false);
                }}
              />
            ) : null}
            <Button size="sm" variant="secondary" label={labels.cancel} onClick={() => setImage(false)} />
            <Button
              size="sm"
              variant="primary"
              label={labels.apply}
              isDisabled={
                locked || !alt.trim() || !assets.some((item) => item.id === assetId && item.available)
              }
              onClick={() => {
                if (locked || !assets.some((item) => item.id === assetId && item.available) || !alt.trim())
                  return;
                const attrs = { assetId, alt: alt.trim(), align: imageAlign, size: imageSize };
                if (editingImage) editor.chain().focus().updateAttributes(N.ASSET, attrs).run();
                else editor.chain().focus().insertContent({ type: N.ASSET, attrs }).run();
                setImage(false);
              }}
            />
          </div>
        </div>
      </Dialog>
    </>
  );
}
