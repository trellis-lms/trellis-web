"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack } from "@astryxdesign/core/Stack";
import {
  RECALL_FORMS as F,
  RECALL_AUTHOR_ACTIONS as A,
  type RecallDraft,
} from "@/entities/learning/library/recallAuthoring.types";
import { RECALL_RATINGS } from "@/entities/learning/library/flashcard.constants";
import { PREP_IDS } from "@/entities/learning/personalization/examPrep.constants";
import type { PrepOutcome } from "@/entities/learning/personalization/examPrep.types";
import type { PracticeEntry } from "@/entities/learning/library/practiceLibrary.types";
import { formatDateTime } from "@/shared/lib/format";
import { randomId } from "@/shared/lib/id";
import { usePersonalPrep } from "./PersonalPrepContext";
import { PrepNotice } from "./PrepNotice";
const NEW_RECALL = "new-recall";
export function PersonalRecallLibrary() {
  const prep = usePersonalPrep(),
    t = useTranslations("personalPrep"),
    locale = useLocale(),
    [editing, setEditing] = useState<string | null>(null),
    [removing, setRemoving] = useState<PracticeEntry | null>(null),
    [result, setResult] = useState<PrepOutcome | null>(null);
  return (
    <section className="min-w-0 space-y-4">
      <header className="space-y-3">
        <h2 className="text-xl font-semibold">{t("recallTitle")}</h2>
        <p className="text-sm text-fg-muted">{t("recallNote")}</p>
        <Button
          variant="primary"
          label={t("createRecall")}
          isDisabled={!prep.actor.available || prep.actor.guest}
          onClick={() => setEditing(NEW_RECALL)}
        />
      </header>
      <PrepNotice result={result} />
      <ul className="divide-y divide-border">
        {prep.recalls.map((entry) => (
          <li key={entry.id} className="min-w-0 space-y-3 py-4">
            <p className="text-xs text-fg-muted">{entry.personal?.versions.at(-1)?.subject}</p>
            <h3 className="font-semibold break-words whitespace-pre-wrap">{entry.term}</h3>
            <p className="text-xs text-fg-muted">
              {t("dueAt", { date: formatDateTime(entry.dueAt, locale) })}
            </p>
            <RecallPractice key={entry.id + ":" + entry.revision} entry={entry} />
            <HStack gap={2} wrap="wrap">
              <Button size="sm" label={t("editRecall")} onClick={() => setEditing(entry.id)} />
              <Button
                size="sm"
                variant="ghost"
                label={t("deleteRecall")}
                onClick={() => setRemoving(entry)}
              />
            </HStack>
          </li>
        ))}
      </ul>
      {editing ? (
        <Dialog
          isOpen
          onOpenChange={(open) => {
            if (!open) setEditing(null);
          }}
          purpose="required"
        >
          <DialogHeader title={t(editing === NEW_RECALL ? "createRecall" : "editRecall")} />
          <RecallEditor
            key={prep.actor.userId + ":" + editing}
            entry={prep.recalls.find((e) => e.id === editing)}
            onClose={() => setEditing(null)}
          />
        </Dialog>
      ) : null}
      <Dialog
        isOpen={Boolean(removing)}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
        purpose="form"
      >
        <DialogHeader title={t("deleteRecall")} />
        <section className="space-y-4 p-4">
          <p>{t("deleteRecallNote")}</p>
          <Button
            variant="destructive"
            label={t("confirmDelete")}
            onClick={async () => {
              if (!removing) return;
              const next = await prep.authorRecall(
                {
                  kind: A.REMOVE,
                  commandId: randomId(PREP_IDS.REQUEST),
                  itemId: removing.id,
                  expectedRevision: removing.revision,
                },
                prep.generation,
              );
              setResult(next);
              if (next.ok) setRemoving(null);
            }}
          />
        </section>
      </Dialog>
    </section>
  );
}
function RecallEditor({ entry, onClose }: { entry?: PracticeEntry; onClose: () => void }) {
  const prep = usePersonalPrep(),
    t = useTranslations("personalPrep"),
    [initial] = useState<RecallDraft>(
      () =>
        entry?.personal?.versions.at(-1) ?? { subject: "", form: F.TERM, prompt: "", answer: "", steps: [] },
    ),
    [draft, setDraft] = useState(initial),
    [expected] = useState(entry?.revision ?? 0),
    [result, setResult] = useState<PrepOutcome | null>(null),
    [busy, setBusy] = useState(false),
    [discard, setDiscard] = useState(false);
  return (
    <section className="min-w-0 space-y-4 p-4">
      <TextInput
        label={t("subject")}
        value={draft.subject}
        onChange={(subject) => setDraft({ ...draft, subject })}
      />
      <Selector
        label={t("recallForm")}
        value={draft.form}
        onChange={(value) => {
          const form = Object.values(F).find((v) => v === value);
          if (form) setDraft({ ...draft, form });
        }}
        options={Object.values(F).map((value) => ({ value, label: t(`recallForms.${value}`) }))}
      />
      <TextArea
        label={t(draft.form === F.HIDDEN ? "hiddenPrompt" : "recallPrompt")}
        value={draft.prompt}
        onChange={(prompt) => setDraft({ ...draft, prompt })}
        rows={3}
      />
      {draft.form === F.ORDERED ? (
        <TextArea
          label={t("orderedSteps")}
          value={draft.steps.join("\n")}
          onChange={(steps) => setDraft({ ...draft, steps: steps.split("\n") })}
          rows={4}
        />
      ) : draft.form !== F.HIDDEN ? (
        <TextArea
          label={t("recallAnswer")}
          value={draft.answer}
          onChange={(answer) => setDraft({ ...draft, answer })}
          rows={3}
        />
      ) : (
        <p className="text-xs text-fg-muted">{t("hiddenNote")}</p>
      )}
      <PrepNotice result={result} />
      <HStack gap={2} wrap="wrap">
        <Button
          variant="primary"
          label={t("saveRecall")}
          isDisabled={busy}
          onClick={async () => {
            setBusy(true);
            const next = await prep.authorRecall(
              {
                kind: A.SAVE,
                commandId: randomId(PREP_IDS.REQUEST),
                itemId: entry?.id ?? null,
                expectedRevision: expected,
                draft,
              },
              prep.generation,
            );
            setBusy(false);
            setResult(next);
            if (next.ok) onClose();
          }}
        />
        <Button
          label={t("cancel")}
          isDisabled={busy}
          onClick={() => {
            if (JSON.stringify(draft) === JSON.stringify(initial)) onClose();
            else setDiscard(true);
          }}
        />
      </HStack>
      <Dialog isOpen={discard} onOpenChange={setDiscard} purpose="form">
        <DialogHeader title={t("discardTitle")} />
        <section className="space-y-3 p-4">
          <p>{t("discardNote")}</p>
          <HStack gap={2} wrap="wrap">
            <Button label={t("keepEditing")} onClick={() => setDiscard(false)} />
            <Button variant="destructive" label={t("discard")} onClick={onClose} />
          </HStack>
        </section>
      </Dialog>
    </section>
  );
}
function RecallPractice({ entry }: { entry: PracticeEntry }) {
  const prep = usePersonalPrep(),
    t = useTranslations("personalPrep"),
    locale = useLocale(),
    [revealed, setRevealed] = useState(false),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <section className="space-y-3">
      {revealed ? (
        <>
          <p className="rounded-control bg-canvas p-3 text-sm break-words whitespace-pre-wrap">
            {entry.meaning}
          </p>
          <p className="text-xs text-fg-muted">{t("selfRatingNote")}</p>
          <HStack gap={2} wrap="wrap">
            {Object.values(RECALL_RATINGS).map((rating) => (
              <Button
                key={rating}
                size="sm"
                label={t(`ratings.${rating}`)}
                isDisabled={busy || entry.dueAt > prep.getNow()}
                onClick={async () => {
                  setBusy(true);
                  const result = await prep.reviewRecall(
                    {
                      itemId: entry.id,
                      clientReviewId: randomId(PREP_IDS.REQUEST),
                      expectedRevision: entry.revision,
                      rating,
                    },
                    prep.generation,
                  );
                  setBusy(false);
                  setMessage(
                    result.ok
                      ? t("reviewSaved", { date: formatDateTime(result.dueAt, locale) })
                      : t("reviewConflict"),
                  );
                }}
              />
            ))}
          </HStack>
        </>
      ) : (
        <Button size="sm" label={t("reveal")} onClick={() => setRevealed(true)} />
      )}
      {message ? (
        <p role="status" className="text-xs">
          {message}
        </p>
      ) : null}
    </section>
  );
}
