"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { TextInput } from "@astryxdesign/core/TextInput";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Button } from "@astryxdesign/core/Button";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import type { PrepOutcome } from "@/entities/learning/personalization/examPrep.types";
import { usePersonalPrep } from "./PersonalPrepContext";
import { PrepNotice } from "./PrepNotice";
export function QuestionFamilyManager({ bankId, area }: { bankId: string; area: ContentArea }) {
  const prep = usePersonalPrep(),
    t = useTranslations("personalPrep"),
    choices = prep.familyChoices(bankId, area),
    [name, setName] = useState(""),
    [selected, setSelected] = useState<string[]>([]),
    [confirmed, setConfirmed] = useState(false),
    [result, setResult] = useState<PrepOutcome | null>(null),
    [busy, setBusy] = useState(false);
  if (choices.length < 2) return null;
  return (
    <details className="min-w-0 space-y-4 rounded-control border border-border p-4">
      <summary className="cursor-pointer font-semibold">{t("families")}</summary>
      <p className="text-xs text-fg-muted">{t("familyNote")}</p>
      <TextInput label={t("familyName")} value={name} onChange={setName} />
      <ul className="max-h-64 overflow-auto">
        {choices.map((c) => (
          <li key={c.id} className="py-2">
            <CheckboxInput
              label={c.prompt + " · " + c.id}
              value={selected.includes(c.id)}
              onChange={(checked) =>
                setSelected(checked ? [...selected, c.id] : selected.filter((v) => v !== c.id))
              }
            />
          </li>
        ))}
      </ul>
      <CheckboxInput label={t("confirmFamily")} value={confirmed} onChange={setConfirmed} />
      <Button
        label={t("saveFamily")}
        isDisabled={busy || !confirmed || selected.length < 2 || !name.trim()}
        onClick={async () => {
          setBusy(true);
          const next = await prep.saveFamily(
            { familyId: null, expectedRevision: 0, bankId, name, revisionIds: selected, confirmed },
            prep.generation,
            area,
          );
          setBusy(false);
          setResult(next);
          if (next.ok) {
            setName("");
            setSelected([]);
            setConfirmed(false);
          }
        }}
      />
      <PrepNotice result={result} />
      <ul className="space-y-2">
        {prep
          .families(area)
          .filter((v) => v.bankId === bankId)
          .map((family) => (
            <li key={family.id} className="text-sm">
              {family.name} · {t("familyCount", { count: family.revisionIds.length })}
            </li>
          ))}
      </ul>
    </details>
  );
}
