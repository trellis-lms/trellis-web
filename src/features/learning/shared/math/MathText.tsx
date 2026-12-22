"use client";
import { useEffect, useState } from "react";
import { splitMath } from "@/entities/learning/examText/examMath";

type Renderer = (tex: string) => string;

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
    loaded = (tex) =>
      temml.renderToString(`${DISPLAY_STYLE} ${tex}`, { throwOnError: false, annotate: true });
    return loaded;
  });
  return loading;
}

/** Text that may carry `$…$` formulas. Plain text renders as is and never loads the renderer. */
export function MathText({ text, className }: { text: string; className?: string }) {
  const parts = splitMath(text);
  const needsMath = parts.some((part) => part.kind === "math");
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

  if (!needsMath) return <span className={className}>{text}</span>;
  return (
    <span className={className}>
      {parts.map((part, index) =>
        part.kind === "text" ? (
          <span key={index}>{part.text}</span>
        ) : render ? (
          <span
            key={index}
            className="inline-block max-w-full align-middle"
            // Temml escapes the source and builds only MathML elements; no HTML from the text gets through.
            dangerouslySetInnerHTML={{ __html: render(part.tex) }}
          />
        ) : (
          <code key={index} className="font-mono text-fg-muted">
            {part.tex}
          </code>
        ),
      )}
    </span>
  );
}
