"use client";
import { useAttemptKey } from "@/shared/hooks/useAttemptKey";
import { useMemo, useState, useRef } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import { canWriteQuestionBank } from "@/entities/instructor/questions/questionBank.preview";
import { parseContentImport } from "@/entities/learning/contentImport/contentImport.parser";
import {
  IMPORT_FORMATS as F,
  IMPORT_LIMITS as L,
  IMPORT_FILTERS as FILTER,
} from "@/entities/learning/contentImport/contentImport.constants";
import type {
  ImportFormat,
  ImportRepair,
  ImportCommand,
  ImportReceipt,
  ImportError,
} from "@/entities/learning/contentImport/contentImport.types";
import { useInstructorPreview } from "../../studio/shared/preview/InstructorPreviewContext";
import { QuestionBankManager } from "./QuestionBankManager";
import { ContentImportSource } from "./ContentImportSource";
import { ContentImportRows } from "./ContentImportRows";
import { useWorkspaceNavigation } from "../WorkspaceNavigationContext";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { LEARNER_PREVIEW_ROUTES } from "@/shared/constants/routes/learnerPreview.routes";
export function ContentImportWorkspace({
  area = CONTENT_AREAS.TEACHING,
  onBack,
}: {
  area?: ContentArea;
  onBack?: () => void;
}) {
  const preview = useInstructorPreview(),
    actor = preview.contentActor(area);
  return <ImportEditor key={`${area}:${actor.userId}:${actor.persona}`} area={area} onBack={onBack} />;
}
type Review = {
  command: ImportCommand;
  generation: string;
  bankName: string;
  rows: { id: string; prompt: string; number: number }[];
  excluded: number;
};
function ImportEditor({ area, onBack }: { area: ContentArea; onBack?: () => void }) {
  const t = useTranslations("importFirst.import"),
    preview = useInstructorPreview(),
    navigation = useWorkspaceNavigation();
  const [source, setSource] = useState(""),
    [format, setFormat] = useState<ImportFormat>(F.TEXT),
    [repairs, setRepairs] = useState<Record<string, ImportRepair>>({}),
    [selected, setSelected] = useState<string[]>([]),
    [filter, setFilter] = useState<string>(FILTER.ALL),
    [page, setPage] = useState(0),
    [sourceRevision, setSourceRevision] = useState(0),
    [points, setPoints] = useState("1"),
    [topic, setTopic] = useState(""),
    [review, setReview] = useState<Review | null>(null),
    [confirmed, setConfirmed] = useState(false),
    [receipt, setReceipt] = useState<ImportReceipt | null>(null),
    [error, setError] = useState<ImportError | null>(null),
    [pending, setPending] = useState(false),
    [discard, setDiscard] = useState(false);
  const attemptKey = useAttemptKey(`${area}:${sourceRevision}:${selected.join(",")}`, "content-import");
  const busy = useRef(false),
    actor = preview.contentActor(area);
  const bank = preview.model.questionBanks.find(
    (b) => b.id === preview.selectedBanks[area] && canWriteQuestionBank(actor.persona, b, actor.userId),
  );
  const existing = useMemo(
    () =>
      preview.model.questionBank
        .filter((q) => q.bankId === bank?.id)
        .flatMap((q) => q.revisions.at(-1)?.payload ?? []),
    [preview.model.questionBank, bank?.id],
  );
  const draft = useMemo(
    () => parseContentImport({ source, format, repairs }, bank?.subject ?? "", existing),
    [source, format, repairs, bank?.subject, existing],
  );
  const visible = draft.rows.filter(
    (row) =>
      filter === FILTER.ALL || (filter === FILTER.ERRORS ? row.issues.length > 0 : row.issues.length === 0),
  );
  const safePage = Math.min(page, Math.max(0, Math.ceil(visible.length / L.PAGE_SIZE) - 1));
  const chosen = draft.rows.filter((r) => selected.includes(r.id));
  const dirtyKey =
    area === CONTENT_AREAS.TEACHING ? STUDIO_ROUTES.studioQuestionImport : LEARNER_PREVIEW_ROUTES.library;
  function edited() {
    attemptKey.settle(true);
    setReview(null);
    setConfirmed(false);
    setReceipt(null);
    setError(null);
    navigation?.markDirty(dirtyKey, true);
  }
  function changeSource(value: string, nextFormat: ImportFormat) {
    edited();
    setSource(value);
    setFormat(nextFormat);
    setRepairs({});
    setSelected([]);
    setPage(0);
    setSourceRevision((v) => v + 1);
  }
  function repair(id: string, value: ImportRepair) {
    edited();
    setRepairs((current) => ({ ...current, [id]: value }));
  }
  function select(id: string, checked: boolean) {
    edited();
    setSelected((ids) => (checked ? [...new Set([...ids, id])] : ids.filter((value) => value !== id)));
  }
  function prepareReview() {
    if (!bank || !chosen.length || draft.issues.length || chosen.some((r) => r.issues.length || !r.payload))
      return;
    const command: ImportCommand = {
      bankId: bank.id,
      expectedBankRevision: bank.revision,
      source,
      format,
      repairs: structuredClone(repairs),
      requestId: attemptKey.current(),
      selectedIds: chosen.map((r) => r.id),
      confirmed: false,
    };
    setError(null);
    setReceipt(null);
    setConfirmed(false);
    setReview({
      command,
      generation: preview.contentGeneration(area),
      bankName: bank.name,
      rows: chosen.map((r) => ({ id: r.localId, number: r.order, prompt: r.payload?.prompt ?? "" })),
      excluded: draft.rows.length - chosen.length,
    });
  }
  async function commit() {
    if (busy.current || !review || !confirmed) return;
    busy.current = true;
    setPending(true);
    setError(null);
    const result = await preview.importContent(
      { ...review.command, confirmed: true },
      review.generation,
      area,
    );
    busy.current = false;
    setPending(false);
    if (result.ok) {
      setReceipt(result.receipt);
      navigation?.markDirty(dirtyKey, false);
    } else setError(result.error);
  }
  const currentReview =
    review &&
    bank?.id === review.command.bankId &&
    (receipt || bank.revision === review.command.expectedBankRevision) &&
    review.generation === preview.contentGeneration(area);
  return (
    <section className="mx-auto w-full min-w-0 space-y-5">
      <Button
        size="sm"
        variant="ghost"
        label={t("back")}
        href={onBack ? undefined : STUDIO_ROUTES.studioQuestionBank}
        onClick={
          onBack
            ? () => {
                if (source && !receipt) setDiscard(true);
                else onBack();
              }
            : undefined
        }
      />
      <header>
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
      </header>
      <QuestionBankManager area={area} />
      {!bank ? (
        <p role="alert" className="rounded-control bg-warning-subtle p-3 text-sm">
          {t("selectBank")}
        </p>
      ) : (
        <p className="text-sm font-medium">
          {t("destination", { name: bank.name, revision: bank.revision })}
        </p>
      )}
      <ContentImportSource
        source={source}
        format={format}
        onChange={changeSource}
        getGeneration={() => preview.contentGeneration(area)}
      />
      <section className="min-w-0 space-y-4 rounded-card border border-border bg-surface p-4">
        <h2 className="text-lg font-semibold">{t("preview")}</h2>
        <p role="status" className="text-sm text-fg-muted">
          {t("summary", {
            count: draft.rows.length,
            valid: draft.rows.filter((r) => !r.issues.length).length,
            selected: chosen.length,
            bytes: draft.bytes,
          })}
        </p>
        {draft.issues.length && source ? (
          <ul role="alert" className="space-y-2 text-sm text-danger">
            {draft.issues.map((issue, i) => (
              <li key={i}>
                {t(`errors.${issue.code}`)} · {issue.location}
              </li>
            ))}
          </ul>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            label={t("selectValid")}
            onClick={() => {
              edited();
              setSelected(draft.rows.filter((r) => !r.issues.length).map((r) => r.id));
            }}
          />
          <Button
            size="sm"
            variant="ghost"
            label={t("clearSelection")}
            onClick={() => {
              edited();
              setSelected([]);
            }}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Selector
            label={t("filter")}
            value={filter}
            options={Object.values(FILTER).map((value) => ({ value, label: t(`filters.${value}`) }))}
            onChange={(value) => {
              setFilter(value);
              setPage(0);
            }}
          />
          <TextInput label={t("bulkPoints")} value={points} onChange={setPoints} inputMode="decimal" />
          <TextInput label={t("bulkTopic")} value={topic} onChange={setTopic} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            label={t("applyPoints")}
            isDisabled={!chosen.length}
            onClick={() => {
              edited();
              setRepairs((current) => ({
                ...current,
                ...Object.fromEntries(chosen.map((r) => [r.id, { ...current[r.id], points }])),
              }));
            }}
          />
          <Button
            size="sm"
            variant="secondary"
            label={t("applyTopic")}
            isDisabled={!chosen.length}
            onClick={() => {
              edited();
              setRepairs((current) => ({
                ...current,
                ...Object.fromEntries(chosen.map((r) => [r.id, { ...current[r.id], topic }])),
              }));
            }}
          />
        </div>
        <ContentImportRows
          rows={visible.slice(safePage * L.PAGE_SIZE, (safePage + 1) * L.PAGE_SIZE)}
          selected={selected}
          repairs={repairs}
          onSelect={select}
          onRepair={repair}
          sourceRevision={sourceRevision}
        />
        <nav className="flex flex-wrap items-center justify-between gap-2" aria-label={t("pages")}>
          <Button
            size="sm"
            variant="secondary"
            label={t("previous")}
            isDisabled={safePage === 0}
            onClick={() => setPage(safePage - 1)}
          />
          <p className="text-xs text-fg-muted">
            {t("page", { number: safePage + 1, total: Math.max(1, Math.ceil(visible.length / L.PAGE_SIZE)) })}
          </p>
          <Button
            size="sm"
            variant="secondary"
            label={t("next")}
            isDisabled={(safePage + 1) * L.PAGE_SIZE >= visible.length}
            onClick={() => setPage(safePage + 1)}
          />
        </nav>
        <Button
          variant="primary"
          label={t("review")}
          isDisabled={
            !bank || !chosen.length || draft.issues.length > 0 || chosen.some((r) => r.issues.length > 0)
          }
          onClick={prepareReview}
        />
      </section>
      {discard ? (
        <Dialog isOpen purpose="form" onOpenChange={setDiscard}>
          <DialogHeader title={t("discardTitle")} />
          <section className="space-y-4 p-5">
            <p className="text-sm">{t("discardNote")}</p>
            <footer className="flex flex-wrap justify-end gap-2">
              <Button label={t("stay")} variant="secondary" onClick={() => setDiscard(false)} />
              <Button
                label={t("discard")}
                variant="destructive"
                onClick={() => {
                  navigation?.markDirty(dirtyKey, false);
                  onBack?.();
                }}
              />
            </footer>
          </section>
        </Dialog>
      ) : null}
      {review ? (
        <Dialog
          isOpen
          purpose="form"
          onOpenChange={(open) => {
            if (!open && !pending) setReview(null);
          }}
        >
          <DialogHeader title={t("reviewTitle")} />
          <section className="min-w-0 space-y-4 p-5">
            <p className="font-semibold">
              {t("destination", { name: review.bankName, revision: review.command.expectedBankRevision })}
            </p>
            <p className="text-sm">
              {t("reviewCount", { count: review.rows.length, excluded: review.excluded })}
            </p>
            <ol className="max-h-60 list-inside list-decimal space-y-2 overflow-y-auto text-sm">
              {review.rows.map((row) => (
                <li key={row.number} className="break-words whitespace-pre-wrap">
                  {t("reviewRow", { number: row.number, id: row.id, prompt: row.prompt })}
                </li>
              ))}
            </ol>
            {!currentReview ? (
              <p role="alert" className="text-sm text-danger">
                {t("errors.stale")}
              </p>
            ) : null}
            <CheckboxInput
              label={t("confirmImport")}
              value={confirmed}
              onChange={setConfirmed}
              isDisabled={pending || Boolean(receipt)}
            />
            {receipt ? (
              <p role="status" className="text-sm text-success">
                {t("committed", { count: receipt.questionIds.length, id: receipt.id })}
              </p>
            ) : null}
            {error ? (
              <p role="alert" className="text-sm text-danger">
                {t(`errors.${error}`)}
              </p>
            ) : null}
            <footer className="flex flex-wrap justify-end gap-2">
              <Button
                variant="secondary"
                label={t(receipt ? "done" : "reload")}
                isDisabled={pending}
                onClick={() => {
                  setReview(null);
                  setConfirmed(false);
                  setError(null);
                }}
              />
              <Button
                variant="primary"
                label={t(receipt ? "retry" : "commit")}
                isLoading={pending}
                isDisabled={!confirmed || !currentReview}
                onClick={() => {
                  void commit();
                }}
              />
            </footer>
          </section>
        </Dialog>
      ) : null}
    </section>
  );
}
