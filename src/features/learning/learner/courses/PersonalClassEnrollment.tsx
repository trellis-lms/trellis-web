"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useOptionalInstructorPreview } from "../../studio/shared/preview/InstructorPreviewContext";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";

export function PersonalClassEnrollment() {
  const t = useTranslations("teaching.enrollment");
  const tErrors = useTranslations("instructor.errors");
  const preview = useOptionalInstructorPreview();
  const [code, setCode] = useState("");
  const [error, setError] = useState<InstructorError | null>(null);
  const [joined, setJoined] = useState(false);
  if (!preview) return null;
  const groups = preview.model.teachingCohorts.filter(
    (group) => group.personal && group.members.some((member) => member.id === preview.learnerIdentity.id),
  );
  return (
    <section className="space-y-4 rounded-card border border-border bg-surface p-5">
      <h2 className="text-lg font-semibold">{t("title")}</h2>
      <p className="text-sm text-fg-muted">{t("description")}</p>
      <form
        className="flex flex-col items-start gap-3 sm:flex-row sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          const result = preview.joinPersonalClass(code);
          if (result.ok) {
            setJoined(true);
            setError(null);
            setCode("");
          } else {
            setJoined(false);
            setError(result.error);
          }
        }}
      >
        <div className="w-full min-w-0 flex-1">
          <TextInput
            label={t("code")}
            value={code}
            onChange={(value) => {
              setCode(value);
              setJoined(false);
              setError(null);
            }}
          />
        </div>
        <Button variant="secondary" type="submit" label={t("join")} isDisabled={!code.trim()} />
      </form>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {tErrors(error)}
        </p>
      ) : null}
      {joined ? (
        <p role="status" className="text-sm text-success">
          {t("joined")}
        </p>
      ) : null}
      {groups.length ? (
        <ul className="divide-y divide-border">
          {groups.map((group) => (
            <li key={group.id} className="py-3">
              <h3 className="font-medium">{group.name}</h3>
              <p className="mt-1 text-xs text-fg-muted">{t("teacher", { name: group.instructorName })}</p>
              {group.personal?.archived ? (
                <p className="mt-1 text-xs text-fg-muted">{t("archived")}</p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
