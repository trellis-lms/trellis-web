"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useArchiveBank, useCreateBank, useRenameBank } from "@/entities/questionBank/questionBank.queries";
import type { BankView } from "@/entities/questionBank/questionBank.types";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useBankName } from "@/entities/questionBank/useBankName";
import { QUESTION_BANK_ERROR_MESSAGES } from "@/entities/questionBank/questionBank.constants";

type Edit = { bank?: BankView; name: string; subject: string };

/** The teacher's banks: which one the list shows, and making, renaming and archiving them. */
export function LiveBankManager({
  banks,
  selectedId,
  onSelect,
}: {
  banks: readonly BankView[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const t = useTranslations("teaching.banks"),
    tFoundation = useTranslations("importFirst.foundation"),
    tLive = useTranslations("instructor.live"),
    tRoot = useTranslations();
  const nameOf = useBankName();
  const [edit, setEdit] = useState<Edit | null>(null);
  const [archive, setArchive] = useState<BankView | null>(null);
  const create = useCreateBank(),
    rename = useRenameBank(),
    remove = useArchiveBank();
  const failure = create.error ?? rename.error ?? remove.error;
  const error = failure
    ? getApiErrorMessage(failure, tRoot, { codeMessages: QUESTION_BANK_ERROR_MESSAGES })
    : null;
  const reset = () => {
    create.reset();
    rename.reset();
    remove.reset();
  };
  const close = () => {
    setEdit(null);
    setArchive(null);
    reset();
  };

  function submit() {
    if (!edit) return;
    const content = { name: edit.name, subject: edit.subject };
    if (edit.bank)
      rename.mutate({ id: edit.bank.id, version: edit.bank.version ?? 0, content }, { onSuccess: close });
    else create.mutate(content, { onSuccess: close });
  }

  return (
    <section className="space-y-4 rounded-card border border-border bg-info-subtle p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">{t("title")}</h2>
        <Button
          variant="secondary"
          size="sm"
          label={t("create")}
          onClick={() => setEdit({ name: "", subject: "" })}
        />
      </div>
      {banks.length ? (
        <>
          <Selector
            label={t("bank")}
            value={selectedId}
            options={[
              { value: "", label: tFoundation("selectBank") },
              ...banks.map((bank) => ({
                value: bank.id,
                label: bank.archived ? tFoundation("archivedName", { name: nameOf(bank) }) : nameOf(bank),
              })),
            ]}
            onChange={onSelect}
          />
          <ul className="divide-y divide-border rounded-control border border-border bg-surface px-4">
            {banks.map((bank) => (
              <li key={bank.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 py-4">
                <div className="min-w-0">
                  <p className="font-semibold break-words">
                    {bank.archived ? tFoundation("archivedName", { name: nameOf(bank) }) : nameOf(bank)}
                  </p>
                  <p className="mt-1 text-xs text-fg-muted">
                    {[bank.subject, t("questions", { count: bank.questionCount ?? 0 })]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    label={tLive("showBank")}
                    onClick={() => onSelect(bank.id)}
                  />
                  {!bank.archived ? (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        label={tFoundation("rename")}
                        onClick={() => setEdit({ bank, name: bank.name, subject: bank.subject ?? "" })}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        label={tFoundation("archive")}
                        onClick={() => setArchive(bank)}
                      />
                    </>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-sm text-fg-muted">{t("empty", { name: t("defaultName") })}</p>
      )}
      {edit ? (
        <Dialog isOpen purpose="form" onOpenChange={(open) => !open && close()}>
          <DialogHeader
            title={edit.bank ? tFoundation("rename") : t("create")}
            onOpenChange={() => close()}
          />
          <form
            className="space-y-4 p-5"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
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
                {error}
              </p>
            ) : null}
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" label={t("cancel")} onClick={close} />
              <Button
                variant="primary"
                type="submit"
                label={edit.bank ? tFoundation("save") : t("create")}
                isLoading={create.isPending || rename.isPending}
                isDisabled={!edit.name.trim()}
              />
            </div>
          </form>
        </Dialog>
      ) : null}
      {archive ? (
        <Dialog isOpen purpose="required" onOpenChange={(open) => !open && close()}>
          <DialogHeader title={tFoundation("archive")} />
          <section className="space-y-4 p-5">
            <p className="text-sm text-fg-muted">{tFoundation("archiveConfirm")}</p>
            {error ? (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            ) : null}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" label={t("cancel")} onClick={close} />
              <Button
                variant="primary"
                label={tFoundation("archive")}
                isLoading={remove.isPending}
                onClick={() =>
                  remove.mutate({ id: archive.id, version: archive.version ?? 0 }, { onSuccess: close })
                }
              />
            </div>
          </section>
        </Dialog>
      ) : null}
    </section>
  );
}
