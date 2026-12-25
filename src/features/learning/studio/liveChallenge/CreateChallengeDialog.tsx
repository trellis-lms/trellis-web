"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Selector } from "@astryxdesign/core/Selector";
import { Switch } from "@astryxdesign/core/Switch";
import { LIVE_DEFAULT_SECONDS, LIVE_SECONDS_CHOICES } from "@/entities/liveChallenge/liveChallenge.constants";
import type { LiveSettings } from "@/entities/liveChallenge/liveChallenge.types";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";

export type ChallengeExam = {
  id: string;
  title: string;
  playableCount: number;
  skippedCount: number;
  /** Students are working on it, or will: playing it gives its answers away. */
  isAssigned: boolean;
};
export type CreateChallenge = { examId: string; settings: LiveSettings };

type Props = {
  exams: readonly ChallengeExam[];
  onCreate: (input: CreateChallenge) => void;
  onClose: () => void;
};

export function CreateChallengeDialog({ exams, onCreate, onClose }: Props) {
  const t = useTranslations("liveChallenge.create");
  const [examId, setExamId] = useState(""),
    [seconds, setSeconds] = useState(LIVE_DEFAULT_SECONDS),
    [isSpeedScored, setSpeedScored] = useState(true),
    [isBoardShown, setBoardShown] = useState(true);
  const exam = exams.find((item) => item.id === examId);
  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      purpose="form"
    >
      <DialogHeader title={t("title")} onOpenChange={onClose} />
      {exams.length ? (
        <form
          className="space-y-5 p-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (exam?.playableCount)
              onCreate({ examId, settings: { secondsPerQuestion: seconds, isSpeedScored, isBoardShown } });
          }}
        >
          <div className="space-y-2">
            <Selector
              label={t("exam")}
              placeholder={t("examPlaceholder")}
              hasSearch
              searchPlaceholder={t("search")}
              value={examId}
              onChange={setExamId}
              options={exams.map((item) => ({ value: item.id, label: item.title }))}
            />
            <div role="status" className="space-y-1 text-sm">
              {exam && !exam.playableCount ? <p className="text-danger">{t("none")}</p> : null}
              {exam?.playableCount ? <p>{t("count", { count: exam.playableCount })}</p> : null}
              {exam?.playableCount && exam.skippedCount ? (
                <p className="text-fg-muted">{t("skipped", { count: exam.skippedCount })}</p>
              ) : null}
              {exam?.playableCount && exam.isAssigned ? (
                <p className="rounded-control bg-warning-subtle p-3 text-warning">{t("inUse")}</p>
              ) : null}
            </div>
          </div>
          <Selector
            label={t("seconds")}
            value={String(seconds)}
            onChange={(value) => setSeconds(Number(value))}
            options={LIVE_SECONDS_CHOICES.map((count) => ({
              value: String(count),
              label: t("secondsValue", { count }),
            }))}
          />
          <Switch
            label={t("speed")}
            description={t("speedNote")}
            value={isSpeedScored}
            onChange={setSpeedScored}
          />
          <Switch
            label={t("board")}
            description={t("boardNote")}
            value={isBoardShown}
            onChange={setBoardShown}
          />
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" label={t("cancel")} onClick={onClose} />
            <Button
              type="submit"
              variant="primary"
              label={t(exam?.playableCount && exam.isAssigned ? "submitAnyway" : "submit")}
              isDisabled={!exam?.playableCount}
            />
          </div>
        </form>
      ) : (
        <div className="space-y-4 p-5">
          <p className="text-sm text-fg-muted">{t("noExams")}</p>
          <Button variant="primary" label={t("writeExam")} href={STUDIO_ROUTES.studioAssessmentFromText} />
        </div>
      )}
    </Dialog>
  );
}
