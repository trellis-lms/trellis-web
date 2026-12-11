"use client";
import { unsupportedTextControls } from "@/entities/learning/contentImport/contentImport.parser";
import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { FileInput } from "@astryxdesign/core/FileInput";
import { Selector } from "@astryxdesign/core/Selector";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Button } from "@astryxdesign/core/Button";
import {
  IMPORT_ENCODINGS,
  IMPORT_EXTENSIONS as EXT,
  IMPORT_FORMATS as F,
  IMPORT_LIMITS as L,
  IMPORT_FILE_ACCEPT,
  IMPORT_ERRORS as E,
} from "@/entities/learning/contentImport/contentImport.constants";
import {
  CONTENT_IMPORT_EXAMPLE,
  CONTENT_TEXT_EXAMPLE,
  CONTENT_TEXT_GRAMMAR,
  CONTENT_IMPORT_SCHEMA,
} from "@/entities/learning/contentImport/contentImport.protocol";
import type { ImportFormat, ImportError } from "@/entities/learning/contentImport/contentImport.types";
export function ContentImportSource({
  source,
  format,
  onChange,
  getGeneration,
}: {
  source: string;
  format: ImportFormat;
  onChange: (source: string, format: ImportFormat) => void;
  getGeneration: () => string;
}) {
  const t = useTranslations("importFirst.import");
  const [file, setFile] = useState<File | null>(null),
    [error, setError] = useState<ImportError | null>(null),
    [loading, setLoading] = useState(false),
    [copied, setCopied] = useState(false);
  const epoch = useRef(0);
  function edit(value: string, nextFormat: ImportFormat) {
    epoch.current += 1;
    setLoading(false);
    setError(null);
    onChange(value, nextFormat);
  }
  async function readFile(value: File | File[] | null) {
    const next = Array.isArray(value) ? value[0] : value;
    const token = ++epoch.current,
      generation = getGeneration();
    setFile(next ?? null);
    setError(null);
    if (!next) {
      setLoading(false);
      return;
    }
    if (next.size > L.SOURCE_BYTES) {
      setError(E.SIZE);
      setLoading(false);
      return;
    }
    const extension = next.name.split(".").at(-1)?.toLowerCase();
    if (extension !== EXT.TEXT && extension !== EXT.JSON) {
      setError(E.TYPE);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const buffer = await next.arrayBuffer();
      const text = new TextDecoder(IMPORT_ENCODINGS.UTF8, { fatal: true }).decode(buffer);
      if (token !== epoch.current || generation !== getGeneration()) {
        if (token === epoch.current) setError(E.CONTEXT);
        return;
      }
      if (unsupportedTextControls(text)) {
        setError(E.TYPE);
        return;
      }
      onChange(text, extension === EXT.JSON ? F.JSON : F.TEXT);
    } catch {
      if (token === epoch.current) setError(E.READ);
    } finally {
      if (token === epoch.current) setLoading(false);
    }
  }
  const prompt = `${t("externalPrompt")}\n\n${JSON.stringify(CONTENT_IMPORT_SCHEMA, null, 2)}\n\n${t("example")}\n${CONTENT_IMPORT_EXAMPLE}\n\n${CONTENT_TEXT_GRAMMAR}`;
  return (
    <section className="min-w-0 space-y-4 rounded-card border border-border bg-surface p-4">
      <h2 className="text-lg font-semibold">{t("sourceTitle")}</h2>
      <p className="text-sm text-fg-muted">{t("limits")}</p>
      <FileInput
        label={t("file")}
        value={file}
        onChange={(value) => {
          void readFile(value);
        }}
        accept={IMPORT_FILE_ACCEPT}
        mode="dropzone"
        placeholder={t("chooseFile")}
        description={t("supportedFiles")}
        isLoading={loading}
      />
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {t(`errors.${error}`)}
        </p>
      ) : null}
      <Selector
        label={t("format")}
        value={format}
        options={Object.values(F).map((value) => ({ value, label: t(value) }))}
        onChange={(value) => edit(source, value === F.JSON ? F.JSON : F.TEXT)}
      />
      <TextArea label={t("source")} value={source} onChange={(value) => edit(value, format)} rows={12} />
      <details className="min-w-0 space-y-3 border-t border-border pt-3">
        <summary className="cursor-pointer font-medium">{t("formatHelp")}</summary>
        <p className="text-sm text-fg-muted">{t("defaults")}</p>
        <pre className="max-h-80 overflow-auto rounded-control bg-canvas p-3 text-xs break-all whitespace-pre-wrap">
          {CONTENT_TEXT_GRAMMAR}
        </pre>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            label={t("loadJson")}
            onClick={() => edit(CONTENT_IMPORT_EXAMPLE, F.JSON)}
          />
          <Button
            size="sm"
            variant="secondary"
            label={t("loadText")}
            onClick={() => edit(CONTENT_TEXT_EXAMPLE, F.TEXT)}
          />
        </div>
        <TextArea label={t("prompt")} value={prompt} isReadOnly rows={10} />
        <Button
          size="sm"
          variant="secondary"
          label={t(copied ? "copied" : "copyPrompt")}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(prompt);
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}
        />
      </details>
    </section>
  );
}
