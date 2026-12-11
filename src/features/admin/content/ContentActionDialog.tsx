"use client";
import { useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Button } from "@astryxdesign/core/Button";
import { CONTENT_ACTIONS, DATASET_LICENSES } from "@/entities/adminContent/adminContent.constants";
import type {
  ContentCommand,
  ContentError,
  DatasetLicense,
} from "@/entities/adminContent/adminContent.types";
import { CAPABILITIES, PREVIEW_DELAY_MS } from "@/entities/identityAdmin/identityAdmin.constants";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { useAdminContent } from "../shared/providers/AdminContentProvider";
const DIALOG_WIDTH = "40rem";
export function ContentActionDialog({ initial, onClose }: { initial: ContentCommand; onClose: () => void }) {
  const t = useTranslations("adminContent");
  const tCommon = useTranslations("adminAccess");
  const content = useAdminContent();
  const { can } = useAdminPreview();
  const [reason, setReason] = useState(initial.reason);
  const [confirmed, setConfirmed] = useState(false);
  const [verified, setVerified] = useState<string[]>([]);
  const [license, setLicense] = useState<DatasetLicense>(
    initial.kind === CONTENT_ACTIONS.RIGHTS ? initial.license : DATASET_LICENSES.UNKNOWN,
  );
  const [evidence, setEvidence] = useState(initial.kind === CONTENT_ACTIONS.RIGHTS ? initial.evidence : "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ContentError | null>(null);
  const [done, setDone] = useState(false);
  const busy = useRef(false);
  const questions =
    "questionIds" in initial
      ? content.model.questions.filter((item) => initial.questionIds.includes(item.id))
      : [];
  const dataset =
    "datasetId" in initial ? content.model.datasets.find((item) => item.id === initial.datasetId) : undefined;
  const close = (open: boolean) => {
    if (!open && !busy.current) {
      onClose();
    }
  };
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || done) {
      return;
    }
    busy.current = true;
    setPending(true);
    setError(null);
    await new Promise<void>((resolve) => setTimeout(resolve, PREVIEW_DELAY_MS));
    let command = { ...initial, reason, confirmed };
    if (initial.kind === CONTENT_ACTIONS.RIGHTS) {
      command = { ...initial, reason, confirmed, license, evidence };
    }
    if ("questionIds" in initial) {
      command = { ...initial, reason, confirmed, verifiedIds: verified };
    }
    const result = content.execute(command);
    if (result.ok) {
      setDone(true);
    } else {
      setError(result.error);
    }
    busy.current = false;
    setPending(false);
  }
  return (
    <Dialog isOpen onOpenChange={close} purpose="form" width={DIALOG_WIDTH}>
      <DialogHeader
        title={t(`actions.${initial.kind}`)}
        subtitle={dataset?.title ?? t("selectedQuestions", { count: questions.length })}
        onOpenChange={close}
      />
      {done ? (
        <div className="flex flex-col gap-4 p-4">
          <p role="status" className="rounded-control bg-success-subtle p-4 text-sm text-success">
            {t("saved")}
          </p>
          <Button variant="primary" label={tCommon("actions.done")} onClick={onClose} />
        </div>
      ) : (
        <form className="flex flex-col gap-4 p-4" onSubmit={submit} noValidate>
          <p className="rounded-control bg-info-subtle p-4 text-sm text-fg-brand">
            {t(`impacts.${initial.kind}`)}
          </p>
          {questions.length ? (
            <ul className="divide-y divide-border">
              {questions.map((question) => (
                <li key={question.id} className="flex flex-col gap-3 py-3">
                  <p className="text-sm font-medium">{question.title}</p>
                  {initial.kind === CONTENT_ACTIONS.APPROVE &&
                  can(CAPABILITIES.QUESTION_ANSWERS) &&
                  content.canUseSource(question.datasetId, question.datasetVersion, question.scope) ? (
                    <>
                      <p className="text-sm text-fg-muted">{question.stem}</p>
                      <p className="text-sm">
                        {t("answerLabel")}:{" "}
                        {question.options.find((item) => item.id === question.answerId)?.text ??
                          t("missingAnswer")}
                      </p>
                      <CheckboxInput
                        label={t("verifyAnswer", { title: question.title })}
                        value={verified.includes(question.id)}
                        isDisabled={pending}
                        onChange={(value) =>
                          setVerified((current) =>
                            value ? [...current, question.id] : current.filter((id) => id !== question.id),
                          )
                        }
                      />
                    </>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
          {initial.kind === CONTENT_ACTIONS.RIGHTS ? (
            <>
              <Selector
                label={t("license")}
                value={license}
                onChange={(value) => {
                  const found = Object.values(DATASET_LICENSES).find((item) => item === value);
                  if (found) {
                    setLicense(found);
                  }
                }}
                options={Object.values(DATASET_LICENSES).map((value) => ({
                  value,
                  label: t(`licenses.${value}`),
                }))}
                isDisabled={pending}
              />
              <TextArea
                label={t("rightsEvidence")}
                value={evidence}
                onChange={setEvidence}
                isRequired
                isDisabled={pending}
                description={t("evidenceHint")}
              />
            </>
          ) : null}
          <TextArea
            label={tCommon("fields.reason")}
            value={reason}
            onChange={setReason}
            isRequired
            isDisabled={pending}
          />
          <CheckboxInput
            label={t("confirm")}
            value={confirmed}
            onChange={setConfirmed}
            isDisabled={pending}
          />
          {error ? (
            <p role="alert" className="text-sm text-danger">
              {t(`errors.${error}`)}
            </p>
          ) : null}
          <p className="text-xs text-fg-muted">{tCommon("form.localOnly")}</p>
          <div className="flex flex-wrap justify-end gap-3">
            <Button
              variant="secondary"
              label={tCommon("actions.cancel")}
              isDisabled={pending}
              onClick={onClose}
            />
            <Button
              type="submit"
              variant={
                initial.kind === CONTENT_ACTIONS.REVOKE || initial.kind === CONTENT_ACTIONS.REJECT
                  ? "destructive"
                  : "primary"
              }
              label={t(`actions.${initial.kind}`)}
              isLoading={pending}
            />
          </div>
        </form>
      )}
    </Dialog>
  );
}
