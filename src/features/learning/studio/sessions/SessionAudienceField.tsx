"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { SESSION_AUDIENCES as A } from "@/entities/instructor/sessions/assessmentSession.constants";
import {
  audienceLearners,
  eligibleSessionLearners,
} from "@/entities/instructor/sessions/assessmentSession.selectors";
import type {
  AssessmentSession,
  SessionSettings,
} from "@/entities/instructor/sessions/assessmentSession.types";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";

export function SessionAudienceField({
  session,
  settings,
  onChange,
  isReadOnly,
}: {
  session: AssessmentSession;
  settings: SessionSettings;
  onChange: (settings: SessionSettings) => void;
  isReadOnly: boolean;
}) {
  const t = useTranslations("instructor.sessions"),
    preview = useInstructorPreview();
  const [search, setSearch] = useState("");
  const eligible = eligibleSessionLearners(preview.model, session, preview.persona);
  const included = audienceLearners(preview.model, session, settings, preview.persona);
  const options =
    settings.audience === A.COHORTS
      ? preview.model.teachingCohorts
          .filter((c) => eligible.some((l) => l.cohortId === c.id))
          .map((c) => ({ id: c.id, name: c.name }))
      : eligible.map((l) => ({ id: l.id, name: l.name }));
  const visible = options.filter((o) => o.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
  const selectedCount = visible.filter((o) => settings.audienceIds.includes(o.id)).length;
  return (
    <fieldset className="min-w-0 space-y-3 border-t border-border pt-4">
      <legend className="text-base font-semibold">{t("audience")}</legend>
      <Selector
        label={t("audience")}
        value={settings.audience}
        isDisabled={isReadOnly}
        options={Object.values(A).map((value) => ({ value, label: t(value) }))}
        onChange={(value) => {
          const audience = Object.values(A).find((a) => a === value);
          if (audience) {
            onChange({ ...settings, audience, audienceIds: [] });
            setSearch("");
          }
        }}
      />
      <p className="text-xs leading-relaxed text-fg-muted">{t("eligibilityNote")}</p>
      {settings.audience !== A.ALL ? (
        <>
          <TextInput label={t("audienceSearch")} value={search} onChange={setSearch} />
          <CheckboxInput
            label={t("selectVisible", { count: visible.length })}
            isDisabled={isReadOnly || !visible.length}
            value={selectedCount === 0 ? false : selectedCount === visible.length ? true : "indeterminate"}
            onChange={(checked) =>
              onChange({
                ...settings,
                audienceIds: checked
                  ? [...new Set([...settings.audienceIds, ...visible.map((o) => o.id)])]
                  : settings.audienceIds.filter((id) => !visible.some((o) => o.id === id)),
              })
            }
          />
          {visible.length ? (
            <ul className="grid max-h-60 gap-3 overflow-y-auto py-1 sm:grid-cols-2">
              {visible.map((o) => (
                <li key={o.id}>
                  <CheckboxInput
                    label={o.name}
                    value={settings.audienceIds.includes(o.id)}
                    isDisabled={isReadOnly}
                    onChange={(checked) =>
                      onChange({
                        ...settings,
                        audienceIds: checked
                          ? [...new Set([...settings.audienceIds, o.id])]
                          : settings.audienceIds.filter((id) => id !== o.id),
                      })
                    }
                  />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title={t("empty")} />
          )}
        </>
      ) : null}
      <details className="rounded-control bg-canvas p-3 text-sm">
        <summary className="cursor-pointer font-medium">{t("included", { count: included.length })}</summary>
        <ul className="mt-2 max-h-40 list-inside list-disc overflow-y-auto text-fg-muted">
          {included.map((l) => (
            <li key={l.id}>{l.name}</li>
          ))}
        </ul>
      </details>
    </fieldset>
  );
}
