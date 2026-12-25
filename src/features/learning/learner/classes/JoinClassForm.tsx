"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { TextInput } from "@astryxdesign/core/TextInput";
import { UserPlus } from "@/ui/icons/lucide";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";

/** Joins a class with the invite code the teacher shared; the class then appears in the student's list. */
export function JoinClassForm({ onJoined }: { onJoined?: () => void }) {
  const t = useTranslations("learnerClasses.join"),
    tErrors = useTranslations("instructor.errors"),
    preview = useOptionalInstructorPreview();
  const [code, setCode] = useState(""),
    [error, setError] = useState<InstructorError | null>(null),
    [joined, setJoined] = useState(false);
  if (!preview) return null;
  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-5">
      <span className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-tint-mint">
          <Icon icon={UserPlus} size="sm" />
        </span>
        <span className="min-w-0">
          <h2 className="font-semibold">{t("title")}</h2>
          <p className="text-xs text-fg-muted">{t("hint")}</p>
        </span>
      </span>
      <form
        className="flex flex-col gap-3 sm:flex-row sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          const result = preview.joinPersonalClass(code);
          setJoined(result.ok);
          setError(result.ok ? null : result.error);
          if (result.ok) {
            setCode("");
            onJoined?.();
          }
        }}
      >
        <span className="min-w-0 flex-1">
          <TextInput
            label={t("code")}
            value={code}
            onChange={(value) => {
              setCode(value);
              setJoined(false);
              setError(null);
            }}
          />
        </span>
        <Button variant="primary" type="submit" label={t("submit")} isDisabled={!code.trim()} />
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
    </section>
  );
}
