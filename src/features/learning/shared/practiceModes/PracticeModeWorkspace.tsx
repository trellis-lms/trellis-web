"use client";
import { useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { HStack } from "@astryxdesign/core/Stack";
import {
  PRACTICE_MODES as M,
  PRACTICE_MODE_ACTIONS as A,
  PRACTICE_MODE_LIMITS as L,
  PRACTICE_MODE_ERRORS as E,
} from "@/entities/learning/practiceModes/practiceMode.constants";
import type {
  PracticeMode,
  PracticeModeCommand,
  PracticeModeOutcome,
} from "@/entities/learning/practiceModes/practiceMode.types";
import { formatDateTime } from "@/shared/lib/format";
import { STUDY_PACK_ROUTES } from "@/shared/constants/routes/studyPack.routes";
import { usePracticeModes } from "./PracticeModeContext";
import { AssessmentRuntimeContext } from "../assessment/AssessmentRuntimeContext";
import { LearnerAssessmentRuntime } from "../assessment/LearnerAssessmentRuntime";
export function PracticeModeWorkspace() {
  const api = usePracticeModes(),
    t = useTranslations("practiceModes"),
    locale = useLocale();
  const [sourceKey, setSourceKey] = useState(""),
    [mode, setMode] = useState<PracticeMode>(M.MASTERY),
    [count, setCount] = useState<number>(L.DEFAULT_ITEMS),
    [minutes, setMinutes] = useState<number>(L.DEFAULT_MINUTES),
    [selected, setSelected] = useState<string | null>(null),
    [busy, setBusy] = useState(false),
    [outcome, setOutcome] = useState<PracticeModeOutcome | null>(null),
    key = useRef<string | null>(null);
  const source = api.sources.find((s) => s.key === sourceKey),
    available = source ? api.count(source.source, mode) : 0;
  async function run(command: PracticeModeCommand) {
    setBusy(true);
    try {
      const result = await api.run(command, api.generation);
      setOutcome(result);
      return result;
    } catch {
      const result = { ok: false as const, error: E.SOURCE };
      setOutcome(result);
      return result;
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="min-w-0 space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-fg-muted">{t("intro")}</p>
        <p className="text-xs text-fg-muted">{t("mock")}</p>
        <Button variant="secondary" label={t("packs")} href={STUDY_PACK_ROUTES.learning} />
      </header>
      <form
        className="space-y-4 rounded-control border border-border p-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!source) return;
          key.current ??= crypto.randomUUID();
          const r = await run({
            kind: A.START,
            requestId: key.current,
            source: source.source,
            mode,
            count,
            minutes,
          });
          if (r.ok) {
            setSelected(r.sessionId ?? null);
            key.current = null;
          }
        }}
      >
        <Selector
          label={t("source")}
          value={sourceKey}
          onChange={(v) => {
            setSourceKey(v);
            key.current = null;
          }}
          options={[
            { value: "", label: t("select") },
            ...api.sources.map((s) => ({ value: s.key, label: s.title })),
          ]}
        />
        <Selector
          label={t("mode")}
          value={mode}
          onChange={(v) => {
            const found = Object.values(M).find((m) => m === v);
            if (found) {
              setMode(found);
              key.current = null;
            }
          }}
          options={Object.values(M).map((value) => ({ value, label: t(`modes.${value}`) }))}
        />
        <p className="text-sm text-fg-muted">{t(`descriptions.${mode}`)}</p>
        <NumberInput
          label={t("count")}
          value={count}
          onChange={(v) => {
            setCount(v);
            key.current = null;
          }}
          min={1}
          max={L.ITEMS}
          isIntegerOnly
        />
        {mode === M.TIMED ? (
          <NumberInput
            label={t("minutes")}
            value={minutes}
            onChange={(v) => {
              setMinutes(v);
              key.current = null;
            }}
            min={1}
            max={L.MINUTES}
            isIntegerOnly
          />
        ) : null}
        <p>{t("available", { count: available })}</p>
        <p className="min-h-20 text-sm text-warning">{available < count ? t("shortage") : null}</p>
        <Button type="submit" label={t("start")} isDisabled={busy || !api.available || !source} />
      </form>
      {outcome ? (
        <p role={outcome.ok ? "status" : "alert"} className={outcome.ok ? "text-success" : "text-danger"}>
          {outcome.ok ? t(outcome.duplicate ? "alreadySaved" : "saved") : t(`errors.${outcome.error}`)}
        </p>
      ) : null}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">{t("preferences")}</h2>
        <p className="text-sm text-fg-muted">{t("preferencesNote")}</p>
        <CheckboxInput
          label={t("showMilestones")}
          value={api.preferences.enabled}
          isDisabled={busy || !api.available}
          onChange={(enabled) => {
            void run({
              kind: A.PREFERENCES,
              expectedRevision: api.preferences.revision,
              enabled,
              xpEnabled: api.preferences.xpEnabled,
            });
          }}
        />
        <CheckboxInput
          label={t("enableXp")}
          value={api.preferences.xpEnabled}
          isDisabled={busy || !api.available || !api.preferences.enabled}
          onChange={(xpEnabled) => {
            void run({
              kind: A.PREFERENCES,
              expectedRevision: api.preferences.revision,
              enabled: api.preferences.enabled,
              xpEnabled,
            });
          }}
        />
        {api.preferences.enabled ? (
          <>
            {api.preferences.xpEnabled ? (
              <p>{t("xp", { count: api.awards.reduce((sum, a) => sum + a.xp, 0) })}</p>
            ) : null}
            <ul className="divide-y divide-border">
              {api.awards.map((a) => (
                <li key={a.id} className="py-3">
                  {t(`milestones.${a.kind}`)} · {formatDateTime(a.at, locale)}
                  {api.preferences.xpEnabled ? t("awardXp", { count: a.xp }) : null}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">{t("history")}</h2>
        {!api.runs.length ? (
          <p>{t("empty")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {api.runs.map((r) => (
              <li key={r.id} className="space-y-3 py-3">
                <h3 className="font-semibold break-words">
                  {r.title} · {t(`modes.${r.mode}`)}
                </h3>
                <p className="text-xs text-fg-muted">{formatDateTime(r.at, locale)}</p>
                <HStack gap={2} wrap="wrap">
                  <Button label={t("open")} variant="secondary" onClick={() => setSelected(r.id)} />
                  {api.preferences.enabled
                    ? r.attempts.flatMap((a) =>
                        a.milestones
                          .filter((kind) => !api.awards.some((award) => award.kind === kind))
                          .map((milestone) => (
                            <Button
                              key={a.id + milestone}
                              label={t("claim", { name: t(`milestones.${milestone}`) })}
                              isDisabled={busy || !api.available}
                              onClick={() => {
                                void run({ kind: A.AWARD, attemptId: a.id, milestone });
                              }}
                            />
                          )),
                      )
                    : null}
                </HStack>
              </li>
            ))}
          </ul>
        )}
      </section>
      {selected ? (
        <section className="space-y-3">
          <Button label={t("close")} variant="ghost" onClick={() => setSelected(null)} />
          <AssessmentRuntimeContext.Provider value={api.runtime}>
            <LearnerAssessmentRuntime key={selected} sessionId={selected} />
          </AssessmentRuntimeContext.Provider>
        </section>
      ) : null}
    </section>
  );
}
