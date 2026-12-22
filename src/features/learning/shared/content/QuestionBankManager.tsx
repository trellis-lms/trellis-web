"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { INSTRUCTOR_PERSONAS } from "@/entities/instructor/model/instructor.constants";
import {
  canReadQuestionBank,
  canWriteQuestionBank,
} from "@/entities/instructor/questions/questionBank.preview";
import { BANK_ACTIONS, CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import type { ContentArea, OwnedQuestionBank } from "@/entities/instructor/questions/questionBank.types";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { useInstructorPreview } from "../../studio/shared/preview/InstructorPreviewContext";

type EditBank = { bank?: OwnedQuestionBank; name: string; subject: string; generation: number };
export function QuestionBankManager({ area = CONTENT_AREAS.TEACHING }: { area?: ContentArea }) {
  const t = useTranslations("teaching.banks"),
    tFoundation = useTranslations("importFirst.foundation"),
    tErrors = useTranslations("instructor.errors");
  const preview = useInstructorPreview(),
    actor = preview.contentActor(area);
  const [edit, setEdit] = useState<EditBank | null>(null),
    [archive, setArchive] = useState<OwnedQuestionBank | null>(null),
    [error, setError] = useState<InstructorError | null>(null);
  const banks = preview.model.questionBanks.filter((bank) =>
    canReadQuestionBank(actor.persona, bank, actor.userId),
  );
  const selected = banks.find((bank) => bank.id === preview.selectedBanks[area]);
  const mayCreate = actor.persona === INSTRUCTOR_PERSONAS.PERSONAL;
  return (
    <section className="space-y-4 rounded-card border border-border bg-info-subtle p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">{t("title")}</h2>
          {banks.length ? <p className="mt-1 text-sm text-fg-muted">{tFoundation("explicitBank")}</p> : null}
        </div>
        {mayCreate ? (
          <Button
            variant="secondary"
            size="sm"
            label={t("create")}
            onClick={() => {
              setError(null);
              setEdit({ name: "", subject: "", generation: preview.generation });
            }}
          />
        ) : null}
      </div>
      {banks.length ? (
        <Selector
          label={t("bank")}
          value={selected?.id ?? ""}
          options={[
            { value: "", label: tFoundation("selectBank") },
            ...banks.map((bank) => ({
              value: bank.id,
              label: bank.archived ? tFoundation("archivedName", { name: bank.name }) : bank.name,
            })),
          ]}
          onChange={(id) => preview.selectQuestionBank(id, area)}
        />
      ) : null}
      {selected?.archived ? (
        <p role="status" className="text-sm text-fg-muted">
          {tFoundation("archivedNote")}
        </p>
      ) : null}
      {banks.length ? (
        <ul className="divide-y divide-border rounded-control border border-border bg-surface px-4">
          {banks.map((bank) => (
            <li key={bank.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 py-4">
              <div className="min-w-0">
                <p className="font-semibold break-words">{bank.name}</p>
                <p className="mt-1 text-xs text-fg-muted">
                  {bank.subject} ·{" "}
                  {t("questions", {
                    count: preview.model.questionBank.filter((question) => question.bankId === bank.id)
                      .length,
                  })}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  label={tFoundation("useBank", { name: bank.name })}
                  onClick={() => preview.selectQuestionBank(bank.id, area)}
                />
                {bank.ownerId === actor.userId && canWriteQuestionBank(actor.persona, bank, actor.userId) ? (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      label={tFoundation("rename")}
                      onClick={() => {
                        setError(null);
                        setEdit({
                          bank,
                          name: bank.name,
                          subject: bank.subject,
                          generation: preview.generation,
                        });
                      }}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      label={tFoundation("archive")}
                      onClick={() => {
                        setArchive(bank);
                        setError(null);
                      }}
                    />
                  </>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-fg-muted">{t("empty", { name: t("defaultName") })}</p>
      )}
      {edit ? (
        <Dialog
          isOpen
          onOpenChange={(open) => {
            if (!open) setEdit(null);
          }}
          purpose="form"
        >
          <DialogHeader
            title={edit.bank ? tFoundation("rename") : t("create")}
            onOpenChange={(open) => {
              if (!open) setEdit(null);
            }}
          />
          <form
            className="space-y-4 p-5"
            onSubmit={(event) => {
              event.preventDefault();
              const result = edit.bank
                ? preview.applyBank(
                    {
                      kind: BANK_ACTIONS.RENAME,
                      bankId: edit.bank.id,
                      expectedRevision: edit.bank.revision,
                      name: edit.name,
                      subject: edit.subject,
                    },
                    edit.generation,
                    area,
                  )
                : preview.createQuestionBank(
                    { name: edit.name, subject: edit.subject },
                    edit.generation,
                    area,
                  );
              if (result.ok) {
                setEdit(null);
                setError(null);
              } else setError(result.error);
            }}
          >
            <TextInput label={t("name")} value={edit.name} onChange={(name) => setEdit({ ...edit, name })} />
            <TextInput
              label={t("subject")}
              value={edit.subject}
              onChange={(subject) => setEdit({ ...edit, subject })}
            />
            <p className="text-xs text-fg-muted">{t("subjectNote")}</p>
            {error ? (
              <p role="alert" className="text-sm text-danger">
                {tErrors(error)}
              </p>
            ) : null}
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" label={t("cancel")} onClick={() => setEdit(null)} />
              <Button
                variant="primary"
                type="submit"
                label={edit.bank ? tFoundation("save") : t("create")}
                isDisabled={!edit.name.trim() || !edit.subject.trim()}
              />
            </div>
          </form>
        </Dialog>
      ) : null}
      {archive ? (
        <Dialog
          isOpen
          onOpenChange={(open) => {
            if (!open) setArchive(null);
          }}
          purpose="required"
        >
          <DialogHeader title={tFoundation("archive")} />
          <section className="space-y-4 p-5">
            <p className="text-sm text-fg-muted">{tFoundation("archiveConfirm")}</p>
            {error ? (
              <p role="alert" className="text-sm text-danger">
                {tErrors(error)}
              </p>
            ) : null}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" label={t("cancel")} onClick={() => setArchive(null)} />
              <Button
                variant="primary"
                label={tFoundation("archive")}
                onClick={() => {
                  const result = preview.applyBank(
                    { kind: BANK_ACTIONS.ARCHIVE, bankId: archive.id, expectedRevision: archive.revision },
                    preview.generation,
                    area,
                  );
                  if (result.ok) setArchive(null);
                  else setError(result.error);
                }}
              />
            </div>
          </section>
        </Dialog>
      ) : null}
    </section>
  );
}
