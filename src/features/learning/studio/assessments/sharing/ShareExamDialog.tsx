"use client";

import { useState, type SyntheticEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { TextInput } from "@astryxdesign/core/TextInput";
import { SHARING_ERROR_MESSAGES } from "@/entities/questionSetSharing/questionSetSharing.constants";
import {
  useExamShares,
  useRevokeExamShare,
  useShareExam,
} from "@/entities/questionSetSharing/questionSetSharing.queries";
import { getApiErrorMessage } from "@/shared/api/errors";

const DIALOG_WIDTH = 560;

/** Shares one exam, read-only, with a person named by their exact address, and takes it back. */
export function ShareExamDialog({ examId, onClose }: { examId: string; onClose: () => void }) {
  const t = useTranslations("examSharing.dialog"),
    tRoot = useTranslations();
  const shares = useExamShares(examId);
  const share = useShareExam(examId),
    revoke = useRevokeExamShare(examId);
  const [email, setEmail] = useState("");
  const messageOf = (error: unknown) =>
    getApiErrorMessage(error, tRoot, {
      codeMessages: SHARING_ERROR_MESSAGES,
      validationMessages: SHARING_ERROR_MESSAGES,
    });

  function submit(event: SyntheticEvent) {
    event.preventDefault();
    if (email.trim()) share.mutate(email.trim(), { onSuccess: () => setEmail("") });
  }

  let people;
  if (shares.isError)
    people = (
      <div role="alert" className="flex flex-col items-start gap-2">
        <p className="text-sm text-danger">{messageOf(shares.error)}</p>
        <Button variant="secondary" size="sm" label={t("retry")} onClick={() => void shares.refetch()} />
      </div>
    );
  else if (!shares.data)
    people = (
      <div role="status" aria-label={t("loading")}>
        <Skeleton height={48} />
      </div>
    );
  else if (!shares.data.length) people = <p className="text-sm text-fg-muted">{t("nobody")}</p>;
  else
    people = (
      <ul className="divide-y divide-border rounded-card border border-border">
        {shares.data.map((person) => (
          <li key={person.id} className="flex min-w-0 items-center justify-between gap-3 p-3">
            <span className="min-w-0">
              <span className="block text-sm font-semibold break-words">{person.name}</span>
              {person.email ? (
                <span className="block text-xs break-all text-fg-muted">{person.email}</span>
              ) : null}
            </span>
            <Button
              variant="ghost"
              size="sm"
              label={t("revoke")}
              aria-label={t("revokeFrom", { name: person.name })}
              isLoading={revoke.isPending && revoke.variables === person.id}
              onClick={() => revoke.mutate(person.id)}
            />
          </li>
        ))}
      </ul>
    );

  return (
    <Dialog isOpen purpose="form" width={DIALOG_WIDTH} onOpenChange={(next) => !next && onClose()}>
      <DialogHeader title={t("title")} onOpenChange={() => onClose()} />
      <div className="flex min-w-0 flex-col gap-4 p-5">
        <p className="text-sm text-fg-muted">{t("note")}</p>
        <form noValidate onSubmit={submit} className="flex min-w-0 flex-col gap-3">
          <TextInput
            type="email"
            label={t("email")}
            placeholder={t("emailPlaceholder")}
            value={email}
            onChange={(value) => {
              setEmail(value);
              share.reset();
            }}
            autoComplete="off"
            width="100%"
          />
          {share.isError ? (
            <p role="alert" className="text-sm text-danger">
              {messageOf(share.error)}
            </p>
          ) : null}
          <span className="self-end">
            <Button
              type="submit"
              variant="primary"
              label={t("submit")}
              isLoading={share.isPending}
              isDisabled={!email.trim()}
            />
          </span>
        </form>
        <section className="flex min-w-0 flex-col gap-2">
          <h3 className="text-sm font-semibold">{t("people")}</h3>
          {revoke.isError ? (
            <p role="alert" className="text-sm text-danger">
              {messageOf(revoke.error)}
            </p>
          ) : null}
          {people}
        </section>
      </div>
    </Dialog>
  );
}
