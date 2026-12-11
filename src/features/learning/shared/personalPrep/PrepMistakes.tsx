"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack } from "@astryxdesign/core/Stack";
import type { ExamGoal } from "@/entities/learning/personalization/examPrep.types";
import {
  PREP_ACTIONS as A,
  PREP_PURPOSES as P,
  PREP_LIMITS as L,
  MISTAKE_STATES as S,
} from "@/entities/learning/personalization/examPrep.constants";
import { formatDateTime } from "@/shared/lib/format";
import { usePersonalPrep, type PrepMistake } from "./PersonalPrepContext";
import { usePrepAction } from "./usePrepAction";
import { PrepNotice } from "./PrepNotice";
export function PrepMistakes({ goal }: { goal: ExamGoal }) {
  const prep = usePersonalPrep(),
    t = useTranslations("personalPrep"),
    mistakes = prep.mistakes(goal);
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">{t("mistakes")}</h2>
      <p className="text-sm text-fg-muted">{t(prep.actor.personalization ? "mistakesNote" : "consentOff")}</p>
      {!mistakes.length ? (
        <p className="text-sm">{t("noMistakes")}</p>
      ) : (
        <ul className="divide-y divide-border">
          {mistakes.map((m) => (
            <li key={m.revisionId} className="min-w-0 py-4">
              <MistakeEditor
                key={m.revisionId + ":" + m.revision + ":" + m.info.history.length}
                mistake={m}
                goal={goal}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
function MistakeEditor({ mistake: m, goal }: { mistake: PrepMistake; goal: ExamGoal }) {
  const prep = usePersonalPrep(),
    t = useTranslations("personalPrep"),
    locale = useLocale(),
    action = usePrepAction(),
    [note, setNote] = useState(m.note),
    [tags, setTags] = useState(m.tags.join(", ")),
    [state, setState] = useState(m.state === S.RECOVERED ? S.REVIEWED : m.state),
    [alternative, setAlternative] = useState(m.alternatives[0]?.id ?? "");
  const due = m.info.lastWrong
      ? new Date(Date.parse(m.info.lastWrong.at) + L.DAY_MS).toISOString()
      : prep.getNow(),
    delayedAllowed = due <= prep.getNow();
  return (
    <section className="min-w-0 space-y-3">
      <h3 className="font-semibold break-words">{m.prompt}</h3>
      <p className="text-sm">
        {t("mistakeMeta", { count: m.info.wrong.length, state: t(`mistakeStates.${m.state}`) })}
      </p>
      <p className="text-xs break-all text-fg-muted">
        {m.revisionId} · {m.info.lastWrong?.attemptId}
      </p>
      <details>
        <summary className="cursor-pointer text-sm">{t("explanation")}</summary>
        <p className="mt-2 text-sm whitespace-pre-wrap">{m.explanation || t("noExplanation")}</p>
      </details>
      <TextArea label={t("mistakeNote")} value={note} onChange={setNote} rows={2} />
      <TextInput label={t("tags")} value={tags} onChange={setTags} />
      <Selector
        label={t("reviewState")}
        value={state}
        onChange={(v) => {
          if (v === S.UNRESOLVED || v === S.REVIEWED) setState(v);
        }}
        options={[S.UNRESOLVED, S.REVIEWED].map((value) => ({ value, label: t(`mistakeStates.${value}`) }))}
      />
      <HStack gap={2} wrap="wrap">
        <Button
          size="sm"
          label={t("saveNote")}
          isDisabled={action.pending}
          onClick={() => {
            void action.run({
              kind: A.NOTE,
              revisionId: m.revisionId,
              expectedRevision: m.revision,
              note,
              tags: tags
                .split(",")
                .map((v) => v.trim())
                .filter(Boolean),
              state,
            });
          }}
        />
        <Button
          size="sm"
          label={t("retry")}
          isDisabled={action.pending}
          onClick={() => {
            void action.run({ kind: A.RETRY, goalId: goal.id, revisionId: m.revisionId, purpose: P.RETRY });
          }}
        />
        <Button
          size="sm"
          variant="primary"
          label={t("delayedCheck")}
          isDisabled={action.pending || !delayedAllowed}
          onClick={() => {
            void action.run({ kind: A.RETRY, goalId: goal.id, revisionId: m.revisionId, purpose: P.DELAYED });
          }}
        />
      </HStack>
      <p className="text-xs text-fg-muted">{t("delayedNote", { date: formatDateTime(due, locale) })}</p>
      {m.info.delayed ? <p className="text-sm text-success">{t("sameQuestionRecovery")}</p> : null}
      {m.info.transfer ? <p className="text-sm text-success">{t("equivalentTransfer")}</p> : null}
      {m.alternatives.length ? (
        <HStack gap={2} wrap="wrap">
          <Selector
            label={t("approvedAlternative")}
            value={alternative}
            onChange={setAlternative}
            options={m.alternatives.map((v) => ({ value: v.id, label: v.prompt }))}
          />
          <Button
            size="sm"
            label={t("tryAlternative")}
            isDisabled={action.pending}
            onClick={() => {
              void action.run({
                kind: A.RETRY,
                goalId: goal.id,
                revisionId: m.revisionId,
                purpose: P.ALTERNATE,
                alternativeRevisionId: alternative,
              });
            }}
          />
        </HStack>
      ) : (
        <p className="text-xs text-fg-muted">{t("noAlternative")}</p>
      )}
      <PrepNotice result={action.result} />
    </section>
  );
}
