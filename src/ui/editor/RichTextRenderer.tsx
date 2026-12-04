import type { ReactNode } from "react";
import Image from "next/image";
import { cn } from "../lib/cn";
import { isRichDocument, richImageClasses, RICH_NODE as N } from "./richText.document";
import type { RichAsset, RichDocument, RichNode } from "./richText.types";
export function RichTextRenderer({
  value,
  assets = [],
  unavailableLabel,
  tableLabel,
  className,
}: {
  value: RichDocument;
  assets?: readonly RichAsset[];
  unavailableLabel: string;
  tableLabel: string;
  className?: string;
}) {
  if (!isRichDocument(value)) return <p className="text-sm text-fg-muted">{unavailableLabel}</p>;
  function render(node: RichNode, index: number): ReactNode {
    const children = node.content?.map(render);
    switch (node.type) {
      case N.TEXT: {
        let text: ReactNode = node.text;
        for (const mark of node.marks ?? []) {
          switch (mark.type) {
            case "bold":
              text = <strong>{text}</strong>;
              break;
            case "italic":
              text = <em>{text}</em>;
              break;
            case "underline":
              text = <u>{text}</u>;
              break;
            case "strike":
              text = <s>{text}</s>;
              break;
            case "code":
              text = <code>{text}</code>;
              break;
            case "link":
              text = (
                <a href={String(mark.attrs?.href)} target="_blank" rel="noopener noreferrer nofollow">
                  {text}
                </a>
              );
              break;
          }
        }
        return <span key={index}>{text}</span>;
      }
      case N.PARAGRAPH:
        return <p key={index}>{children?.length ? children : <br />}</p>;
      case N.HEADING:
        return node.attrs?.level === 2 ? <h2 key={index}>{children}</h2> : <h3 key={index}>{children}</h3>;
      case N.BULLETS:
        return <ul key={index}>{children}</ul>;
      case N.ORDERED:
        return (
          <ol key={index} start={Number(node.attrs?.start ?? 1)}>
            {children}
          </ol>
        );
      case N.ITEM:
        return <li key={index}>{children}</li>;
      case N.QUOTE:
        return <blockquote key={index}>{children}</blockquote>;
      case N.CODE:
        return (
          <pre key={index}>
            <code>{children}</code>
          </pre>
        );
      case N.BREAK:
        return <br key={index} />;
      case N.RULE:
        return <hr key={index} />;
      case N.TABLE:
        return (
          <div key={index} role="region" aria-label={tableLabel} tabIndex={0} className="overflow-x-auto">
            <table>
              <tbody>{children}</tbody>
            </table>
          </div>
        );
      case N.ROW:
        return <tr key={index}>{children}</tr>;
      case N.CELL:
        return (
          <td
            key={index}
            colSpan={Number(node.attrs?.colspan ?? 1)}
            rowSpan={Number(node.attrs?.rowspan ?? 1)}
          >
            {children}
          </td>
        );
      case N.HEADER:
        return (
          <th
            key={index}
            colSpan={Number(node.attrs?.colspan ?? 1)}
            rowSpan={Number(node.attrs?.rowspan ?? 1)}
          >
            {children}
          </th>
        );
      case N.ASSET: {
        const asset = assets.find((item) => item.id === node.attrs?.assetId && item.available);
        return asset ? (
          <figure key={index} className={richImageClasses(node.attrs?.align, node.attrs?.size)}>
            <Image
              src={asset.src}
              alt={String(node.attrs?.alt ?? asset.title)}
              width={800}
              height={480}
              className="h-auto max-w-full rounded-control"
            />
            <figcaption>{String(node.attrs?.alt)}</figcaption>
          </figure>
        ) : (
          <p key={index} className="rounded-control bg-surface-sunken p-3 text-sm text-fg-muted">
            {unavailableLabel}
          </p>
        );
      }
      default:
        return null;
    }
  }
  return (
    <div
      className={cn(
        "prose max-w-none min-w-0 break-words prose-tokens [&_pre]:overflow-x-auto [&_table]:w-full [&_td]:border [&_td]:border-border [&_td]:p-2 [&_th]:border [&_th]:border-border [&_th]:p-2",
        className,
      )}
    >
      {value.content.map(render)}
    </div>
  );
}
