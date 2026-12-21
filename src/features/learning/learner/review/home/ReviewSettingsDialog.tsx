"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { Switch } from "@astryxdesign/core/Switch";
import { DAILY_LIMITS, SENTENCE_CARD_LIMITS } from "@/entities/learning/review/review.constants";
import type { SentenceCardSettings } from "@/entities/learning/review/review.types";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";

type Settings = Omit<SentenceCardSettings, "learnerId">;
type Props = { settings: Settings; onSave: (settings: Settings) => boolean; onClose: () => void };

const DIALOG_WIDTH = 440;
const SWITCH_LAYOUT = { labelPosition: "start", labelSpacing: "spread" } as const;

/** How sentence cards come about and how many new ones a day may bring. */
export function ReviewSettingsDialog({ settings, onSave, onClose }: Props) {
  const t = useTranslations("learnerReview.settings");
  const showToast = useAppToast();
  const [automatic, setAutomatic] = useState(settings.automatic);
  const [newPerDay, setNewPerDay] = useState(settings.newPerDay);

  function save() {
    if (!onSave({ automatic, newPerDay })) {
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
        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <Button label={t("cancel")} onClick={onClose} />
          <Button variant="primary" label={t("save")} onClick={save} />
        </div>
      </div>
    </Dialog>
  );
}
