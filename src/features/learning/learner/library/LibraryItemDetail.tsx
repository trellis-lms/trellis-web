"use client";
import { useRouter } from "@/i18n/navigation";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  LEARNER_IDENTITIES,
  LEARNER_SOURCE_STATES,
  LEARNER_ERRORS,
} from "@/entities/learning/preview/learnerPreview.constants";
import {
  LIBRARY_ACTIONS as A,
  LIBRARY_NOTE_LIMIT,
} from "@/entities/learning/library/practiceLibrary.constants";
import type { PracticeEntry } from "@/entities/learning/library/practiceLibrary.types";
import { learnerCanReadSource } from "@/entities/learning/preview/learnerPreview.selectors";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import { formatDateTime } from "@/shared/lib/format";
import { useLearnerPreview } from "../shared/LearnerPreviewContext";
import { useLibraryAction } from "./useLibraryAction";
export function LibraryItemDetail({ itemId }: { itemId: string }) {
  const t = useTranslations("learnerLibrary"),
    preview = useLearnerPreview();
  const entry = preview.model.library.find(
    (item) => item.id === itemId && item.ownerId === LEARNER_IDENTITIES[preview.persona].id,
  );
  if (!entry) return <EmptyState title={t("unavailable")} description={t("unavailableNote")} />;
  return <Item key={entry.id} entry={entry} />;
}
function Item({ entry }: { entry: PracticeEntry }) {
  const t = useTranslations("learnerLibrary"),
    locale = useLocale(),
    preview = useLearnerPreview(),
    action = useLibraryAction();
  const router = useRouter();
  const [revision, setRevision] = useState(entry.revision);
  const [note, setNote] = useState(entry.personalNote),
    [remove, setRemove] = useState(false),
    [saved, setSaved] = useState(false);
  const source = preview.model.sources.find((item) => item.id === entry.sourceId);
  const readable = source && learnerCanReadSource(preview.model, preview.persona, preview.access, source);
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <Button variant="ghost" size="sm" label={t("back")} href={R.library} />
      <header className="rounded-card border border-border bg-info-subtle p-5">
        <p className="text-xs font-medium text-fg-brand">{t(`kinds.${entry.kind}`)}</p>
        <h1 className="mt-2 text-2xl font-semibold break-words">{entry.term}</h1>
        <p className="mt-2 text-base text-fg-muted">{entry.meaning}</p>
        <p className="mt-3 text-xs text-fg-muted">
          {t("nextDue", { date: formatDateTime(entry.dueAt, locale) })}
        </p>
      </header>
      <section className="rounded-card border border-border bg-surface p-5">
        <h2 className="text-base font-semibold">{t("source")}</h2>
        {readable ? (
          <>
            <p className="mt-2 text-sm text-fg-muted">{entry.sourceCourse}</p>
            <p className="mt-3 text-base leading-relaxed">{entry.example}</p>
            <Button
              className="mt-4"
              size="sm"
              variant="secondary"
              label={t("openSource")}
              href={R.lesson(source.courseSlug, source.lessonId)}
            />
          </>
        ) : (
          <p className="mt-2 text-sm text-fg-muted">{t("sourceUnavailable")}</p>
        )}
        <p className="mt-4 text-xs text-fg-muted">{t("personalPolicy")}</p>
      </section>
      <section className="rounded-card border border-border bg-surface p-5">
        <h2 className="mb-3 text-base font-semibold">{t("noteTitle")}</h2>
        <TextArea
          label={t("note")}
          value={note}
          onChange={(value) => {
            setNote(value);
            setSaved(false);
          }}
          rows={3}
          htmlMaxLength={LIBRARY_NOTE_LIMIT}
        />
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="primary"
            label={t("saveNote")}
            isDisabled={note === entry.personalNote}
            isLoading={action.pending}
            onClick={() => {
              void action.run({ kind: A.NOTE, id: entry.id, note, revision }).then((result) => {
                if (result?.ok) {
                  setSaved(true);
                  setRevision(revision + 1);
                }
              });
            }}
          />
          <Button
            size="sm"
            variant="ghost"
            label={t("cancel")}
            isDisabled={action.pending}
            onClick={() => {
              setNote(entry.personalNote);
              action.clearError();
            }}
          />
          <Button
            className="sm:ml-auto"
            size="sm"
            variant="destructive"
            label={t("remove")}
            isDisabled={action.pending}
            onClick={() => setRemove(true)}
          />
        </div>
        {saved ? (
          <p role="status" className="mt-3 text-sm text-success">
            {t("noteSaved")}
          </p>
        ) : null}
        {action.error ? (
          <p role="alert" className="mt-3 text-sm text-danger">
            {t(`errors.${action.error}`)}
          </p>
        ) : null}
        {action.error === LEARNER_ERRORS.CONFLICT ? (
          <Button
            className="mt-3"
            variant="secondary"
            size="sm"
            label={t("reload")}
            onClick={() => {
              setNote(entry.personalNote);
              setRevision(entry.revision);
              action.clearError();
            }}
          />
        ) : null}
      </section>
      <details className="rounded-control border border-border p-4">
        <summary className="cursor-pointer text-xs font-medium">{t("sourceScenario")}</summary>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            label={t("revokeSource")}
            isDisabled={source?.state === LEARNER_SOURCE_STATES.REVOKED}
            onClick={() => preview.setSourcesAvailable(false)}
          />
          <Button
            size="sm"
            variant="ghost"
            label={t("restoreSource")}
            isDisabled={source?.state === LEARNER_SOURCE_STATES.AVAILABLE}
            onClick={() => preview.setSourcesAvailable(true)}
          />
        </div>
      </details>
      <Dialog isOpen={remove} onOpenChange={setRemove} purpose="form">
        <DialogHeader title={t("removeTitle", { term: entry.term })} />
        <div className="p-5">
          <p className="text-sm leading-relaxed text-fg-muted">{t("removeNote")}</p>
          {action.error ? (
            <p role="alert" className="mt-3 text-sm text-danger">
              {t(`errors.${action.error}`)}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              label={t("cancel")}
              isDisabled={action.pending}
              onClick={() => setRemove(false)}
            />
            <Button
              variant="destructive"
              size="sm"
              label={t("confirmRemove")}
              isLoading={action.pending}
              onClick={() => {
                void action.run({ kind: A.REMOVE, id: entry.id, revision }).then((result) => {
                  if (result?.ok) router.replace(R.library);
                });
              }}
            />
          </div>
        </div>
      </Dialog>
    </div>
  );
}
