"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Button } from "@astryxdesign/core/Button";
import type { ImportCandidate, ImportRepair } from "@/entities/learning/contentImport/contentImport.types";
/** The text parser names a place "line 7/answer"; JSON paths are the author's own and stay as written. */
const TEXT_LINE_LOCATION = /^line (\d+)/;

export function useImportLocation() {
  const t = useTranslations("importFirst.import");
  return (location: string) => {
    const line = TEXT_LINE_LOCATION.exec(location)?.[1];
    return line ? t("atLine", { line: Number(line) }) : location;
  };
}

export function ContentImportRows({
  rows,
  selected,
  repairs,
  onSelect,
  onRepair,
  sourceRevision,
}: {
  rows: ImportCandidate[];
  selected: string[];
  repairs: Record<string, ImportRepair>;
  onSelect: (id: string, checked: boolean) => void;
  onRepair: (id: string, repair: ImportRepair) => void;
  sourceRevision: number;
}) {
  const t = useTranslations("importFirst.import"),
    tQuestions = useTranslations("instructor.questions"),
    locationLabel = useImportLocation();
  return (
    <ol className="min-w-0 divide-y divide-border">
      {rows.map((row) => (
        <li key={`${row.id}:${sourceRevision}`} className="min-w-0 space-y-3 py-4">
          <CheckboxInput
            label={t("row", { number: row.order, id: row.localId || t("missingId") })}
            value={selected.includes(row.id)}
            onChange={(checked) => onSelect(row.id, Boolean(checked))}
          />
          <p className="text-xs break-all text-fg-muted">
            {locationLabel(row.location)} ·{" "}
            {row.payload ? tQuestions(`kinds.${row.payload.kind}`) : t("unknownKind")}
          </p>
          {row.payload?.passage ? (
            <blockquote className="rounded-control bg-canvas p-3 text-sm whitespace-pre-wrap">
              {row.payload.passage}
            </blockquote>
          ) : null}
          <p className="text-sm font-medium break-words whitespace-pre-wrap">
            {row.payload?.prompt ?? (typeof row.raw.prompt === "string" ? row.raw.prompt : t("invalidRow"))}
          </p>
          {row.payload ? (
            <p className="text-xs text-fg-muted">
              {[
                t("rowPoints", { points: row.payload.points }),
                row.payload.subject,
                row.payload.topic,
                row.payload.contentLanguage,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          ) : null}
          {row.answerSources.length ? (
            <dl className="space-y-1 text-xs">
              {row.answerSources.map((a, i) => (
                <section key={i}>
                  <dt className="font-medium">{t(`origins.${a.origin}`)}</dt>
                  <dd className="break-words whitespace-pre-wrap">{a.values.join(" · ")}</dd>
                </section>
              ))}
            </dl>
          ) : null}
          {row.issues.length ? (
            <ul className="space-y-1 text-xs text-danger">
              {row.issues.map((issue, i) => (
                <li key={i}>
                  {t(`errors.${issue.code}`)} · {locationLabel(issue.location)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-success">{t("valid")}</p>
          )}
          <RowRepair row={row} repair={repairs[row.id]} onRepair={(value) => onRepair(row.id, value)} />
        </li>
      ))}
    </ol>
  );
}
function RowRepair({
  row,
  repair,
  onRepair,
}: {
  row: ImportCandidate;
  repair?: ImportRepair;
  onRepair: (repair: ImportRepair) => void;
}) {
  const t = useTranslations("importFirst.import");
  const [json, setJson] = useState(repair?.json ?? JSON.stringify(row.raw, null, 2)),
    [answer, setAnswer] = useState(repair?.answer?.join("\n") ?? "");
  return (
    <details className="min-w-0 space-y-3 rounded-control border border-border p-3">
      <summary className="cursor-pointer text-sm font-medium">{t("repair", { number: row.order })}</summary>
      <p className="text-xs text-fg-muted">{t("repairNote")}</p>
      <TextArea label={t("rowJson", { number: row.order })} value={json} onChange={setJson} rows={8} />
      <Button
        size="sm"
        variant="secondary"
        label={t("applyRepair")}
        onClick={() => onRepair({ ...repair, json })}
      />
      <TextArea
        label={t("reviewedAnswer", { number: row.order })}
        description={t("answerNote")}
        value={answer}
        onChange={setAnswer}
        rows={2}
      />
      <Button
        size="sm"
        variant="secondary"
        label={t("resolve")}
        onClick={() =>
          onRepair({
            ...repair,
            answer: answer
              .split("\n")
              .map((v) => v.trim())
              .filter(Boolean),
          })
        }
      />
      <Button
        size="sm"
        variant="ghost"
        label={t("resetRepair")}
        onClick={() => {
          onRepair({});
          setJson(JSON.stringify(row.raw, null, 2));
          setAnswer("");
        }}
      />
    </details>
  );
}
