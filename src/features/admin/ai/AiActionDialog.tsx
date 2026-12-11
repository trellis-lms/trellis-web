"use client";

import { useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { CheckboxList, CheckboxListItem } from "@astryxdesign/core/CheckboxList";
import { Button } from "@astryxdesign/core/Button";
import {
  AI_ACTIONS,
  AI_CENTS_PER_UNIT,
  AI_CREDENTIAL_REFS,
  AI_MODEL_IDS,
} from "@/entities/adminAi/adminAi.constants";
import { AI_MODELS } from "@/entities/adminAi/adminAi.fixtures";
import type { AiCommand, AiCredentialRef, AiError, AiModelId } from "@/entities/adminAi/adminAi.types";
import { PREVIEW_DELAY_MS } from "@/entities/identityAdmin/identityAdmin.constants";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { Link } from "@/i18n/navigation";
import { useAdminAi } from "../shared/providers/AdminAiProvider";
import { parseAiCost } from "./adminAi.format";

const DIALOG_WIDTH = "40rem";
export function AiActionDialog({ initial, onClose }: { initial: AiCommand; onClose: () => void }) {
  const t = useTranslations("adminAi");
  const tCommon = useTranslations("adminAccess");
  const ai = useAdminAi();
  const [reason, setReason] = useState(initial.reason);
  const [confirmed, setConfirmed] = useState(false);
  const [allowedModels, setAllowedModels] = useState<AiModelId[]>(
    initial.kind === AI_ACTIONS.POLICY ? initial.allowedModels : [],
  );
  const [primaryModel, setPrimaryModel] = useState<AiModelId>(
    initial.kind === AI_ACTIONS.POLICY ? initial.primaryModel : AI_MODEL_IDS.BALANCED,
  );
  const [credentialRef, setCredentialRef] = useState<AiCredentialRef>(
    initial.kind === AI_ACTIONS.POLICY ? initial.credentialRef : AI_CREDENTIAL_REFS.PRIMARY,
  );
  const [monthly, setMonthly] = useState(
    initial.kind === AI_ACTIONS.BUDGET ? String(initial.monthlyLimitCents / AI_CENTS_PER_UNIT) : "",
  );
  const [perRun, setPerRun] = useState(
    initial.kind === AI_ACTIONS.BUDGET ? String(initial.perRunLimitCents / AI_CENTS_PER_UNIT) : "",
  );
  const [quota, setQuota] = useState(
    initial.kind === AI_ACTIONS.BUDGET ? String(initial.monthlyUnitLimit) : "",
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AiError | null>(null);
  const [done, setDone] = useState(false);
  const [resultRunId, setResultRunId] = useState<string | undefined>();
  const busy = useRef(false);
  const provider =
    "providerId" in initial ? ai.model.providers.find((item) => item.id === initial.providerId) : undefined;
  const targetLabel =
    provider?.name ??
    ("runId" in initial
      ? ai.model.runs.find((item) => item.id === initial.runId)?.title
      : "budgetId" in initial
        ? ai.model.budgets.find((item) => item.id === initial.budgetId)?.name
        : t("serviceTitle"));
  function close(open: boolean) {
    if (!open && !busy.current) {
      onClose();
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || done) {
      return;
    }
    busy.current = true;
    setPending(true);
    setError(null);
    await new Promise<void>((resolve) => setTimeout(resolve, PREVIEW_DELAY_MS));
    let command = initial;
    if (initial.kind === AI_ACTIONS.POLICY) {
      command = { ...initial, allowedModels, primaryModel, credentialRef };
    }
    if (initial.kind === AI_ACTIONS.BUDGET) {
      command = {
        ...initial,
        monthlyLimitCents: parseAiCost(monthly),
        perRunLimitCents: parseAiCost(perRun),
        monthlyUnitLimit: Number(quota),
      };
    }
    const result = ai.execute({ ...command, reason, confirmed });
    if (result.ok) {
      setDone(true);
      setResultRunId(result.runId);
    } else {
      setError(result.error);
    }
    busy.current = false;
    setPending(false);
  }
  return (
    <Dialog isOpen onOpenChange={close} purpose="form" width={DIALOG_WIDTH}>
      <DialogHeader title={t(`actions.${initial.kind}`)} subtitle={targetLabel} onOpenChange={close} />
      {done ? (
        <div className="flex flex-col gap-4 p-4">
          <p role="status" className="rounded-control bg-success-subtle p-4 text-sm text-success">
            {t(initial.kind === AI_ACTIONS.TEST ? "testComplete" : "saved")}
          </p>
          {resultRunId ? (
            <Link
              href={ADMIN_PREVIEW_ROUTES.aiRun(resultRunId)}
              onClick={onClose}
              className="text-sm font-medium text-fg-brand"
            >
              {t("followTask")}
            </Link>
          ) : null}
          <Button variant="primary" label={tCommon("actions.done")} onClick={onClose} />
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-4 p-4">
          <p className="rounded-control bg-info-subtle p-4 text-sm text-fg-brand">
            {t(`impacts.${initial.kind}`)}
          </p>
          {initial.kind === AI_ACTIONS.POLICY && provider ? (
            <>
              <CheckboxList
                label={t("fields.allowedModels")}
                value={allowedModels}
                isDisabled={pending}
                onChange={(values) => {
                  const ids = AI_MODELS.filter((item) => values.includes(item.id)).map((item) => item.id);
                  setAllowedModels(ids);
                  if (!ids.includes(primaryModel)) {
                    setPrimaryModel(ids[0] ?? primaryModel);
                  }
                }}
              >
                {AI_MODELS.filter((item) => provider.supportedModels.includes(item.id)).map((item) => (
                  <CheckboxListItem key={item.id} value={item.id} label={item.name} />
                ))}
              </CheckboxList>
              <Selector
                label={t("fields.primaryModel")}
                value={primaryModel}
                options={AI_MODELS.filter((item) => allowedModels.includes(item.id)).map((item) => ({
                  value: item.id,
                  label: item.name,
                }))}
                onChange={(value) => {
                  const found = AI_MODELS.find((item) => item.id === value);
                  if (found) {
                    setPrimaryModel(found.id);
                  }
                }}
                isDisabled={pending}
              />
              <Selector
                label={t("fields.connection")}
                value={credentialRef}
                options={Object.values(AI_CREDENTIAL_REFS).map((value) => ({
                  value,
                  label: t(
                    value === AI_CREDENTIAL_REFS.PRIMARY ? "connections.primary" : "connections.secondary",
                  ),
                }))}
                onChange={(value) => {
                  const found = Object.values(AI_CREDENTIAL_REFS).find((item) => item === value);
                  if (found) {
                    setCredentialRef(found);
                  }
                }}
                isDisabled={pending}
              />
              <p className="text-xs text-fg-muted">{t("policyNote")}</p>
            </>
          ) : null}
          {initial.kind === AI_ACTIONS.BUDGET ? (
            <>
              <TextInput
                label={t("fields.monthlyLimit")}
                inputMode="decimal"
                value={monthly}
                onChange={setMonthly}
                isDisabled={pending}
                description={t("moneyHint")}
              />
              <TextInput
                label={t("fields.perRunLimit")}
                inputMode="decimal"
                value={perRun}
                onChange={setPerRun}
                isDisabled={pending}
              />
              <TextInput
                label={t("fields.unitLimit")}
                inputMode="numeric"
                value={quota}
                onChange={setQuota}
                isDisabled={pending}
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
            <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
              {t(`errors.${error}`)}
            </p>
          ) : null}
          <p className="text-xs text-fg-muted">{tCommon("form.localOnly")}</p>
          <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
            <Button label={tCommon("actions.cancel")} onClick={onClose} isDisabled={pending} />
            <Button
              type="submit"
              variant={
                initial.kind === AI_ACTIONS.PAUSE || initial.kind === AI_ACTIONS.CANCEL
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
