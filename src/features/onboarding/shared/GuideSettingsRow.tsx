"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Switch } from "@astryxdesign/core/Switch";
import { GUIDE_STATES } from "@/entities/guides/guides.constants";
import { useGuide } from "@/entities/guides/guides.queries";
import { SettingsRow } from "@/ui/layout/SettingsRow";
import { GUIDE_KINDS, type GuideEntry } from "./guides.registry";
import { startTour } from "./tour.store";

const WelcomeDialog = dynamic(() => import("../welcome/WelcomeDialog").then((mod) => mod.WelcomeDialog), {
  ssr: false,
});

const useNeverDone = () => false;

/** One guide: its switch, showing what the person sees, and its replay where it has one. */
export function GuideSettingsRow({ entry, name }: { entry: GuideEntry; name: string }) {
  const t = useTranslations("onboarding");
  const { state, setEnabled } = useGuide(entry.role, entry.key);
  const [isReplaying, setReplaying] = useState(false);
  const isByDefault = state === GUIDE_STATES.DEFAULT;
  // A guide that has gone because its work is done reads as off.
  const useIsDone = entry.useIsDone ?? useNeverDone;
  const isDone = useIsDone(isByDefault);
  const isOn = state === GUIDE_STATES.ON || (isByDefault && !isDone);
  const label = t(`guides.${entry.key}.title`);
  const canReplay = entry.kind === GUIDE_KINDS.WELCOME || entry.kind === GUIDE_KINDS.TOUR;

  return (
    <SettingsRow label={label} description={t(`guides.${entry.key}.description`)}>
      <span className="flex items-center gap-3">
        {canReplay ? (
          <Button
            size="sm"
            variant="ghost"
            label={t("replay")}
            aria-label={t("replayNamed", { guide: label, role: t(`roles.${entry.role}`) })}
            onClick={() => (entry.kind === GUIDE_KINDS.TOUR ? startTour(entry.role) : setReplaying(true))}
          />
        ) : null}
        <Switch
          label={t("switchNamed", { guide: label, role: t(`roles.${entry.role}`) })}
          isLabelHidden
          value={isOn}
          isLoading={isByDefault && entry.useIsDone !== undefined && isDone === undefined}
          onChange={setEnabled}
        />
      </span>
      {isReplaying ? (
        <WelcomeDialog role={entry.role} name={name} onSeen={() => setReplaying(false)} />
      ) : null}
    </SettingsRow>
  );
}
