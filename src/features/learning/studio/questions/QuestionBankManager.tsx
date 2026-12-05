"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextInput } from "@astryxdesign/core/TextInput";
import { INSTRUCTOR_PERSONAS } from "@/entities/instructor/model/instructor.constants";
import { canReadQuestionBank } from "@/entities/instructor/questions/questionBank.preview";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";

export function QuestionBankManager() {
  const t = useTranslations("teaching.banks");
  const tErrors = useTranslations("instructor.errors");
  const preview = useInstructorPreview();
  const [open, setOpen] = useState(false),
    [name, setName] = useState(""),
    [subject, setSubject] = useState(""),
    [error, setError] = useState<InstructorError | null>(null);
  const banks = preview.model.questionBanks.filter((bank) =>
    canReadQuestionBank(preview.persona, bank, preview.userId),
  );
  if (
    ![INSTRUCTOR_PERSONAS.PERSONAL, INSTRUCTOR_PERSONAS.INSTRUCTOR, INSTRUCTOR_PERSONAS.UNRELATED].some(
      (persona) => persona === preview.persona,
    )
  )
    return null;
  return (
    <section className="space-y-4 rounded-card border border-border bg-info-subtle p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">{t("title")}</h2>
          <p className="mt-1 text-sm text-fg-muted">{t("description")}</p>
        </div>
        <Button variant="secondary" size="sm" label={t("create")} onClick={() => setOpen(true)} />
      </div>
      {banks.length ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {banks.map((bank) => (
            <li key={bank.id} className="rounded-control border border-border bg-surface p-3">
              <p className="text-sm font-semibold">{bank.name}</p>
              <p className="mt-1 text-xs text-fg-muted">
                {bank.subject} ·{" "}
                {t("questions", {
                  count: preview.model.questionBank.filter((question) => question.bankId === bank.id).length,
                })}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-fg-muted">{t("empty")}</p>
      )}
      <Dialog isOpen={open} onOpenChange={setOpen} purpose="form">
        <DialogHeader title={t("create")} onOpenChange={setOpen} />
        <form
          className="space-y-4 p-5"
          onSubmit={(event) => {
            event.preventDefault();
            const result = preview.createQuestionBank({ name, subject }, preview.generation);
            if (result.ok) {
              setOpen(false);
              setName("");
              setSubject("");
              setError(null);
            } else setError(result.error);
          }}
        >
          <TextInput label={t("name")} value={name} onChange={setName} />
          <TextInput label={t("subject")} value={subject} onChange={setSubject} />
          <p className="text-xs text-fg-muted">{t("subjectNote")}</p>
          {error ? (
            <p role="alert" className="text-sm text-danger">
              {tErrors(error)}
            </p>
          ) : null}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" label={t("cancel")} onClick={() => setOpen(false)} />
            <Button
              variant="primary"
              type="submit"
              label={t("create")}
              isDisabled={!name.trim() || !subject.trim()}
            />
          </div>
        </form>
      </Dialog>
    </section>
  );
}
