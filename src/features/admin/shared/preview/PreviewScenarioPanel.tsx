"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import {
  CAPABILITIES,
  CONNECTIONS,
  OUTCOMES,
  PERSONAS,
} from "@/entities/identityAdmin/identityAdmin.constants";
import { SCREEN_STATES } from "@/ui/layout/PageShell";
import { useAdminPreview } from "../providers/AdminPreviewProvider";
import { useAdminOperations } from "../providers/AdminOperationsProvider";

export function PreviewScenarioPanel() {
  const t = useTranslations("adminAccess");
  const preview = useAdminPreview();
  const operations = useAdminOperations();
  const [check, setCheck] = useState<boolean | null>(null);
  return (
    <details className="rounded-control border border-border bg-surface px-4 py-3">
      <summary className="cursor-pointer text-sm font-medium text-fg">{t("preview.controls")}</summary>
      <div className="mt-4 grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Selector
          label={t("preview.persona")}
          value={preview.persona}
          options={Object.values(PERSONAS).map((value) => ({ value, label: t(`personas.${value}`) }))}
          onChange={(value) => {
            const found = Object.values(PERSONAS).find((item) => item === value);
            if (found) {
              preview.setPersona(found);
            }
          }}
        />
        <Selector
          label={t("preview.screen")}
          value={preview.screen}
          options={Object.values(SCREEN_STATES).map((value) => ({
            value,
            label: t(`screenStates.${value}`),
          }))}
          onChange={(value) => {
            const found = Object.values(SCREEN_STATES).find((item) => item === value);
            if (found) {
              preview.setScreen(found);
            }
          }}
        />
        <Selector
          label={t("preview.outcome")}
          value={preview.outcome}
          options={Object.values(OUTCOMES).map((value) => ({ value, label: t(`outcomes.${value}`) }))}
          onChange={(value) => {
            const found = Object.values(OUTCOMES).find((item) => item === value);
            if (found) {
              preview.setOutcome(found);
            }
          }}
        />
        <Selector
          label={t("preview.connection")}
          value={preview.connection}
          options={Object.values(CONNECTIONS).map((value) => ({ value, label: t(`connections.${value}`) }))}
          onChange={(value) => {
            const found = Object.values(CONNECTIONS).find((item) => item === value);
            if (found) {
              preview.setConnection(found);
            }
            setCheck(null);
          }}
        />
      </div>
      {preview.can(CAPABILITIES.OPERATIONS_READ) ? (
        <div className="mt-4 border-t border-border pt-4">
          <Button
            size="sm"
            label={t("operations.simulateProgressGap")}
            onClick={operations.simulateProgressGap}
          />
        </div>
      ) : null}
      <section
        className="mt-4 flex flex-col gap-3 border-t border-border pt-4"
        aria-label={t("preview.recipient")}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-fg">{t("preview.recipient")}</h2>
          <p className="text-xs text-fg-muted">
            {t("preview.revision", {
              current: preview.model.revision,
              seen: preview.recipient.revision,
              count: preview.recipient.notifications,
            })}
          </p>
        </div>
        <p className="text-sm text-fg-muted">{t("preview.recipientHint")}</p>
        <div className="flex flex-wrap gap-2">
          {preview.recipient.capabilities.length ? (
            preview.recipient.capabilities.map((capability) => (
              <span
                className="rounded-control bg-info-subtle px-2 py-1 text-xs text-fg-brand"
                key={capability}
              >
                {t(`capabilities.${capability}`)}
              </span>
            ))
          ) : (
            <p className="text-sm text-fg-muted">{t("preview.noAccess")}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {preview.connection !== CONNECTIONS.EXPIRED &&
          preview.recipient.capabilities.includes(CAPABILITIES.COURSE_CREATE) ? (
            <Button
              variant="primary"
              size="sm"
              label={t("preview.createDraft")}
              onClick={() => setCheck(preview.checkRecipient())}
            />
          ) : null}
          <Button
            size="sm"
            label={t("preview.checkAccess")}
            onClick={() => setCheck(preview.checkRecipient())}
          />
          <Button
            size="sm"
            label={t("preview.reconnect")}
            onClick={() => {
              preview.reconcile();
              setCheck(null);
            }}
          />
          <Button size="sm" label={t("preview.duplicate")} onClick={() => preview.replayEvent(false)} />
          <Button size="sm" label={t("preview.stale")} onClick={() => preview.replayEvent(true)} />
          <Button
            size="sm"
            label={t("actions.reset")}
            onClick={() => {
              preview.reset();
              setCheck(null);
            }}
          />
        </div>
        <p role="status" className="text-sm text-fg-muted">
          {check === null
            ? t("preview.feedback", { count: preview.recipient.notifications })
            : check
              ? t("preview.allowed")
              : t("preview.denied")}
        </p>
      </section>
    </details>
  );
}
