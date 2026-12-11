"use client";

import { useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextArea } from "@astryxdesign/core/TextArea";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Button } from "@astryxdesign/core/Button";
import type {
  JobTransition,
  OperationsError,
  RecoveryRequest,
} from "@/entities/adminOperations/adminOperations.types";
import { PREVIEW_DELAY_MS } from "@/entities/identityAdmin/identityAdmin.constants";
import { RECOVERY_KINDS, OPERATIONS_ERRORS } from "@/entities/adminOperations/adminOperations.constants";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { Link } from "@/i18n/navigation";
import { AdminTechnicalDetails } from "../shared/preview/AdminTechnicalDetails";
import { useAdminOperations } from "../shared/providers/AdminOperationsProvider";

const DIALOG_WIDTH = "36rem";

export function RecoveryDialog({
  action,
  onClose,
}: {
  action: RecoveryRequest | JobTransition;
  onClose: () => void;
}) {
  const t = useTranslations("adminAccess");
  const operations = useAdminOperations();
  const [reason, setReason] = useState(action.reason);
  const [confirmed, setConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<OperationsError | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const busy = useRef(false);
  const transition = "jobId" in action;
  const target = transition ? action.jobId : action.target;
  const job = operations.model.jobs.find((item) => item.id === target);
  const resource =
    operations.model.events.find((item) => item.id === target) ??
    operations.model.projections.find((item) => item.id === target) ??
    job;
  const title = transition
    ? t(`operations.steps.${action.step}`)
    : action.kind === RECOVERY_KINDS.REPLAY || !resource
      ? t(`operations.kinds.${action.kind}`)
      : t(`operations.featureActions.${resource.feature}`);

  function close(open: boolean) {
    if (!open && !busy.current) {
      onClose();
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || jobId) {
      return;
    }
    busy.current = true;
    setPending(true);
    await new Promise<void>((resolve) => setTimeout(resolve, PREVIEW_DELAY_MS));
    const result = transition
      ? operations.transition({ ...action, reason, confirmed })
      : operations.queue({ ...action, reason, confirmed });
    if (result.ok) {
      setJobId(result.jobId);
    } else {
      setError(result.error);
    }
    busy.current = false;
    setPending(false);
  }
  return (
    <Dialog isOpen onOpenChange={close} width={DIALOG_WIDTH} purpose="form">
      <DialogHeader
        title={title}
        subtitle={resource ? t(`operations.features.${resource.feature}`) : undefined}
        onOpenChange={close}
      />
      {jobId ? (
        <div className="flex flex-col gap-4 p-4">
          <p role="status" className="rounded-control bg-success-subtle p-4 text-sm text-success">
            {t("operations.accepted")}
          </p>
          <Link
            className="text-sm font-medium text-fg-brand"
            href={ADMIN_PREVIEW_ROUTES.job(jobId)}
            onClick={onClose}
          >
            {t("operations.openJob")}
          </Link>
          <Button variant="primary" label={t("actions.done")} onClick={onClose} />
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-4 p-4">
          <p className="rounded-control bg-info-subtle p-4 text-sm text-fg-brand">
            {resource ? t(`operations.impacts.${resource.feature}`) : null}
          </p>
          {resource ? (
            <p className="text-sm text-fg-muted">
              {t("form.scopeSummary", { scope: t(`scopes.${resource.scope}`) })}
            </p>
          ) : null}
          <p className="text-sm leading-relaxed text-fg-muted">{t("operations.impact")}</p>
          <p className="text-xs leading-relaxed text-fg-muted">{t("operations.cancellation")}</p>
          <AdminTechnicalDetails>
            <p>{target}</p>
          </AdminTechnicalDetails>
          <TextArea
            label={t("fields.reason")}
            value={reason}
            onChange={(value) => {
              setReason(value);
              setError(null);
            }}
            isRequired
            isDisabled={pending}
          />
          <CheckboxInput
            label={t("operations.confirm")}
            value={confirmed}
            onChange={(value) => {
              setConfirmed(value);
              setError(null);
            }}
            isDisabled={pending}
          />
          {error ? (
            <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
              {error === OPERATIONS_ERRORS.BUSY ||
              error === OPERATIONS_ERRORS.DUPLICATE ||
              error === OPERATIONS_ERRORS.STATE ||
              error === OPERATIONS_ERRORS.CONFIRM
                ? t(`operations.errors.${error}`)
                : t(`errors.${error}`)}
            </p>
          ) : null}
          <p className="text-xs text-fg-muted">{t("form.localOnly")}</p>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button label={t("actions.cancel")} onClick={onClose} isDisabled={pending} />
            <Button type="submit" variant="primary" label={title} isLoading={pending} />
          </div>
        </form>
      )}
    </Dialog>
  );
}
