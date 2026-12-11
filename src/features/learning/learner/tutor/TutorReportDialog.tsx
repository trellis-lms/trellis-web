"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { TextArea } from "@astryxdesign/core/TextArea";
import type { TutorExchange, TutorReportReason } from "@/entities/learning/tutor/tutor.types";
import {
  TUTOR_ACTIONS as A,
  TUTOR_REPORT_REASONS,
  TUTOR_NOTE_LIMIT,
} from "@/entities/learning/tutor/tutor.constants";
import { tutorExchangeReadable } from "@/entities/learning/tutor/tutor.preview";
import { useLearnerPreview } from "../shared/LearnerPreviewContext";
import { useLearnerAction } from "../shared/useLearnerAction";
import { LearnerActionNotice } from "../shared/LearnerActionNotice";
export function TutorReportDialog({ exchange, onClose }: { exchange: TutorExchange; onClose: () => void }) {
  const t = useTranslations("learnerTutor"),
    preview = useLearnerPreview(),
    action = useLearnerAction();
  const [reason, setReason] = useState<TutorReportReason>(TUTOR_REPORT_REASONS[0]),
    [note, setNote] = useState(""),
    [saved, setSaved] = useState(false);
  const readable = tutorExchangeReadable(preview.model, preview, exchange);
  const existing = preview.model.tutorReports.some(
    (item) => item.exchangeId === exchange.id && item.ownerId === exchange.ownerId,
  );
  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open && !action.pending) onClose();
      }}
      purpose="form"
    >
      <DialogHeader title={t("report.title")} />
      <section className="mt-4 space-y-4">
        <p className="text-sm text-fg-muted">{t("report.note")}</p>
        {readable ? (
          <blockquote className="border-l-2 border-border pl-3 text-sm leading-relaxed">
            {exchange.answer}
          </blockquote>
        ) : (
          <p className="text-sm text-fg-muted">{t("redacted")}</p>
        )}
        <p className="text-xs text-fg-muted">{t("report.metadata")}</p>
        <Selector
          label={t("report.reason")}
          value={reason}
          isDisabled={action.pending || saved || existing}
          onChange={(value) => {
            const next = TUTOR_REPORT_REASONS.find((item) => item === value);
            if (next) setReason(next);
          }}
          options={TUTOR_REPORT_REASONS.map((value) => ({ value, label: t(`report.reasons.${value}`) }))}
        />
        <TextArea
          label={t("report.details")}
          value={note}
          isDisabled={action.pending || saved || existing}
          onChange={setNote}
          rows={3}
          htmlMaxLength={TUTOR_NOTE_LIMIT}
        />
        <LearnerActionNotice error={action.error} />
        {saved || existing ? (
          <p role="status" className="text-sm text-success">
            {t(saved ? "report.saved" : "report.duplicate")}
          </p>
        ) : null}
        <section className="flex flex-wrap gap-2">
          <Button
            label={t("report.submit")}
            variant="primary"
            isDisabled={!readable || existing}
            isLoading={action.pending}
            onClick={() => {
              void action.run({ kind: A.REPORT, exchangeId: exchange.id, reason, note }).then((result) => {
                if (result?.ok) setSaved(true);
              });
            }}
          />
          <Button label={t("close")} isDisabled={action.pending} onClick={onClose} />
        </section>
      </section>
    </Dialog>
  );
}
