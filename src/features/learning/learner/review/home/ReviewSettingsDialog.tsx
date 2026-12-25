"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { Switch } from "@astryxdesign/core/Switch";
import {
  DAILY_GOAL_MINUTES,
  DAILY_LIMITS,
  SENTENCE_CARD_LIMITS,
} from "@/entities/learning/review/review.constants";
import type { SentenceCardSettings } from "@/entities/learning/review/review.types";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";

type Settings = Omit<SentenceCardSettings, "learnerId">;
/** `onSave` answers whether the settings were kept; the server's answer arrives later than the store's. */
type Props = {
  settings: Settings;
  onSave: (settings: Settings) => boolean | Promise<boolean>;
  onClose: () => void;
};

const DIALOG_WIDTH = 440;
const SWITCH_LAYOUT = { labelPosition: "start", labelSpacing: "spread" } as const;

/** How sentence cards come about, how many new ones a day may bring, and the daily study goal. */
export function ReviewSettingsDialog({ settings, onSave, onClose }: Props) {
  const t = useTranslations("learnerReview.settings");
  const showToast = useAppToast();
  const [automatic, setAutomatic] = useState(settings.automatic);
  const [newPerDay, setNewPerDay] = useState(settings.newPerDay);

  const [dailyGoalMinutes, setDailyGoalMinutes] = useState<number>(
    settings.dailyGoalMinutes ?? DAILY_GOAL_MINUTES.DEFAULT,
  );

  const [isSaving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    const isSaved = await onSave({ automatic, newPerDay, dailyGoalMinutes });
    setSaving(false);
    if (!isSaved) {
      showToast({ body: t("failed"), tone: TOAST_TONES.ERROR });
      return;
    }
    showToast({ body: t("saved") });
    onClose();
  }

  return (
    <Dialog
      isOpen
      onOpenChange={(open) => (open ? undefined : onClose())}
      purpose="form"
      width={DIALOG_WIDTH}
    >
      <DialogHeader title={t("title")} onOpenChange={(open) => (open ? undefined : onClose())} />
      <div className="flex flex-col gap-5 px-4 py-5">
        <Switch
          label={t("automatic")}
          description={t("automaticNote")}
          {...SWITCH_LAYOUT}
          width="100%"
          value={automatic}
          onChange={setAutomatic}
        />
        <NumberInput
          label={t("newPerDay")}
          description={t("newPerDayNote", {
            min: SENTENCE_CARD_LIMITS.MIN_NEW_PER_DAY,
            max: SENTENCE_CARD_LIMITS.MAX_NEW_PER_DAY,
            limit: DAILY_LIMITS.NEW_CARDS,
          })}
          value={newPerDay}
          min={SENTENCE_CARD_LIMITS.MIN_NEW_PER_DAY}
          max={SENTENCE_CARD_LIMITS.MAX_NEW_PER_DAY}
          isIntegerOnly
          hasNumberSteppers
          width="100%"
          onChange={setNewPerDay}
        />
        <NumberInput
          label={t("dailyGoal")}
          description={t("dailyGoalNote", { min: DAILY_GOAL_MINUTES.MIN, max: DAILY_GOAL_MINUTES.MAX })}
          value={dailyGoalMinutes}
          min={DAILY_GOAL_MINUTES.MIN}
          max={DAILY_GOAL_MINUTES.MAX}
          isIntegerOnly
          hasNumberSteppers
          width="100%"
          onChange={setDailyGoalMinutes}
        />
        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <Button label={t("cancel")} onClick={onClose} />
          <Button variant="primary" label={t("save")} isLoading={isSaving} onClick={() => void save()} />
        </div>
      </div>
    </Dialog>
  );
}
