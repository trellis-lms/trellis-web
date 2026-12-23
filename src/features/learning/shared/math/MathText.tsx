"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { splitMath, type MathPart } from "@/entities/learning/examText/examMath";
import { splitImages, type ImagePart } from "@/entities/learning/examText/examImage";

type Piece = MathPart | Extract<ImagePart, { kind: "image" }>;
import { ExamImage } from "./ExamImage";

/** The formula as markup, or null when it cannot be read. */
type Renderer = (tex: string) => string | null;

const DISPLAY_STYLE = "\\displaystyle";

let loaded: Renderer | null = null;
let loading: Promise<Renderer> | null = null;

/**
 * Temml turns LaTeX into MathML, which browsers draw with their own math fonts: no stylesheet and
 * no font files. It is fetched once, and only by a page whose text holds a formula.
 */
function loadRenderer(): Promise<Renderer> {
  loading ??= import("temml").then(({ default: temml }) => {
    // Inline style shrinks fractions and limits to script size; on an exam paper they must stay readable.
    loaded = (tex) => {
      try {
        return temml.renderToString(`${DISPLAY_STYLE} ${tex}`, { throwOnError: true, annotate: true });
      } catch {
        // Temml's own message is English only; the caller says it in the reader's language.
        return null;
      }
    };
    return loaded;
  });
  return loading;
}

/**
 * Exam text: plain words, `$…$` formulas and pasted pictures (`![caption](img:id)`). Plain text
 * renders as is and never loads the math renderer.
 */
export function MathText({ text, className }: { text: string; className?: string }) {
  const t = useTranslations("common");
  const pieces = splitImages(text).flatMap((piece): Piece[] =>
    piece.kind === "image" ? [piece] : splitMath(piece.text),
  );
  const needsMath = pieces.some((part) => part.kind === "math");
  const hasImage = pieces.some((part) => part.kind === "image");
  const [render, setRender] = useState<Renderer | null>(() => loaded);

  // The renderer is a separate chunk: loading it is the external system this effect waits on.
  useEffect(() => {
    if (!needsMath || render) return;
    let isLive = true;
    void loadRenderer().then((next) => {
      if (isLive) setRender(() => next);
    });
    return () => {
      isLive = false;
    };
  }, [needsMath, render]);

  if (!needsMath && !hasImage) return <span className={className}>{text}</span>;
  return (
    <span className={className}>
      {pieces.map((part, index) =>
        part.kind === "image" ? (
          <ExamImage key={index} id={part.id} alt={part.alt} />
        ) : part.kind === "text" ? (
          <span key={index}>{part.text}</span>
        ) : render ? (
          <Formula key={index} markup={render(part.tex)} tex={part.tex} invalid={t("invalidFormula")} />
        ) : (
          <code key={index} className="font-mono text-fg-muted">
            {part.tex}
          </code>
        ),
      )}
    </span>
  );
}

function Formula({ markup, tex, invalid }: { markup: string | null; tex: string; invalid: string }) {
  if (markup === null)
    return (
      <span className="text-danger">
        <code className="font-mono">{tex}</code> ({invalid})
      </span>
    );
  return (
    <span
      className="inline-block max-w-full align-middle"
      // Temml escapes the source and builds only MathML elements; no HTML from the text gets through.
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}
