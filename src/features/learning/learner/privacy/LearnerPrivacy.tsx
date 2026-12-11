"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { TextArea } from "@astryxdesign/core/TextArea";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  PRIVACY_KINDS as K,
  PRIVACY_SCOPES,
  PRIVACY_ACTIONS as A,
  PRIVACY_NOTE_LIMIT,
} from "@/entities/learning/privacy/privacy.constants";
import type { PrivacyKind, PrivacyScope } from "@/entities/learning/privacy/privacy.types";
import { LEARNER_IDENTITIES, LEARNER_PERSONAS } from "@/entities/learning/preview/learnerPreview.constants";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import { formatDateTime } from "@/shared/lib/format";
import { useLearnerPreview } from "../shared/LearnerPreviewContext";
import { useLearnerAction } from "../shared/useLearnerAction";
import { LearnerActionNotice } from "../shared/LearnerActionNotice";
export function LearnerPrivacy() {
  const t = useTranslations("learnerPrivacy"),
    locale = useLocale(),
    preview = useLearnerPreview(),
    action = useLearnerAction();
  const [kind, setKind] = useState<PrivacyKind | null>(null),
    [scope, setScope] = useState<PrivacyScope>(PRIVACY_SCOPES[0]),
    [note, setNote] = useState(""),
    [confirmed, setConfirmed] = useState(false),
    [savedId, setSavedId] = useState<string | null>(null),
    [duplicate, setDuplicate] = useState(false);
  const ownerId = LEARNER_IDENTITIES[preview.persona].id;
  const requests = preview.model.privacyRequests.filter((item) => item.ownerId === ownerId);
  if (preview.persona === LEARNER_PERSONAS.NONE)
    return <EmptyState title={t("unavailable")} description={t("unavailableNote")} />;
  function open(value: PrivacyKind) {
    setKind(value);
    setScope(PRIVACY_SCOPES[0]);
    setNote("");
    setConfirmed(false);
    action.clearError();
  }
  return (
    <section className="min-w-0 space-y-5">
      <header>
        <Button variant="ghost" size="sm" label={t("backSettings")} href={R.settings} />
        <h1 className="mt-2 text-2xl font-semibold">{t("requests.title")}</h1>
        <p className="mt-2 text-sm leading-relaxed text-fg-muted">{t("requests.note")}</p>
      </header>
      <section className="rounded-control bg-warning-subtle p-4 text-sm leading-relaxed">
        {t("policy")}
      </section>
      <section className="flex flex-wrap gap-3">
        <Button label={t("kinds.export")} onClick={() => open(K.EXPORT)} />
        <Button variant="secondary" label={t("kinds.delete")} onClick={() => open(K.DELETE)} />
      </section>
      {savedId ? (
        <section role="status" className="space-y-2 text-sm text-success">
          <p>{t(duplicate ? "requests.duplicate" : "requests.saved")}</p>
          <Button label={t("requests.view")} size="sm" href={R.privacyRequest(savedId)} />
        </section>
      ) : null}
      <section>
        <h2 className="text-lg font-semibold">{t("requests.history")}</h2>
        {!requests.length ? (
          <p className="mt-3 text-sm text-fg-muted">{t("requests.empty")}</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {[...requests].reverse().map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <section>
                  <h3 className="text-sm font-medium">{t(`kinds.${item.kind}`)}</h3>
                  <p className="mt-1 text-sm text-fg-muted">
                    {t(`scopes.${item.scope}`)} · {t(`states.${item.state}`)}
                  </p>
                  <p className="mt-1 text-xs text-fg-muted">{formatDateTime(item.at, locale)}</p>
                </section>
                <Button label={t("requests.view")} size="sm" href={R.privacyRequest(item.id)} />
              </li>
            ))}
          </ul>
        )}
      </section>
      <Dialog
        isOpen={kind !== null}
        onOpenChange={(open) => {
          if (!open && !action.pending) setKind(null);
        }}
        purpose="form"
      >
        <DialogHeader title={kind ? t(`kinds.${kind}`) : t("requests.title")} />
        <section className="mt-4 space-y-4">
          <p className="text-sm text-fg-muted">{t("requests.formNote")}</p>
          <Selector
            label={t("scope")}
            value={scope}
            isDisabled={action.pending}
            onChange={(value) => {
              const next = PRIVACY_SCOPES.find((item) => item === value);
              if (next) setScope(next);
            }}
            options={PRIVACY_SCOPES.map((value) => ({ value, label: t(`scopes.${value}`) }))}
          />
          <TextArea
            label={t("note")}
            value={note}
            isDisabled={action.pending}
            onChange={setNote}
            rows={3}
            htmlMaxLength={PRIVACY_NOTE_LIMIT}
          />
          <p className="text-xs leading-relaxed text-fg-muted">{t("retention")}</p>
          <CheckboxInput
            label={t("confirmation")}
            value={confirmed}
            isDisabled={action.pending}
            onChange={setConfirmed}
          />
          <LearnerActionNotice error={action.error} />
          <section className="flex flex-wrap gap-2">
            <Button
              label={t("requests.submit")}
              variant={kind === K.DELETE ? "destructive" : "primary"}
              isDisabled={!confirmed}
              isLoading={action.pending}
              onClick={() => {
                if (kind)
                  void action
                    .run({ kind: A.REQUEST, requestKind: kind, scope, note, confirmed })
                    .then((result) => {
                      if (result?.ok && result.id) {
                        setSavedId(result.id);
                        setDuplicate(Boolean(result.duplicate));
                        setKind(null);
                      }
                    });
              }}
            />
            <Button label={t("cancel")} isDisabled={action.pending} onClick={() => setKind(null)} />
          </section>
        </section>
      </Dialog>
    </section>
  );
}
