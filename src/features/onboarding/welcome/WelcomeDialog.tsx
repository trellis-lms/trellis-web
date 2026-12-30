"use client";

import { useAreaSwitches } from "@/entities/appConfig/appConfig.queries";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { GUIDE_ROLES, type GuideRole } from "@/entities/guides/guides.constants";
import { INTRO_FILMS } from "@/shared/constants/introVideo.constants";
import { IntroVideo } from "../shared/IntroVideo";
import { openTourChain } from "../shared/onboarding.role";
import { startTour } from "../shared/tour.store";
import { useIntroFilms } from "../shared/useIntroFilms";

const DIALOG_WIDTH = 560;
const DIALOG_PURPOSE = "form";

type Props = {
  role: GuideRole;
  name: string;
  /** Both buttons, the close button and Esc count as seen. */
  onSeen: () => void;
};

/** One screen before the first page: what the role gets out of the product and the steps to it. */
export function WelcomeDialog({ role, name, onSeen }: Props) {
  const t = useTranslations("onboarding");
  const { closed } = useAreaSwitches();
  const wanted = role === GUIDE_ROLES.TEACHER ? INTRO_FILMS.TEACHER : INTRO_FILMS.LEARNING;
  const film = useIntroFilms().includes(wanted) ? wanted : null;
  return (
    <Dialog
      isOpen
      width={DIALOG_WIDTH}
      purpose={DIALOG_PURPOSE}
      onOpenChange={(isOpen) => {
        if (!isOpen) onSeen();
      }}
    >
      <DialogHeader title={t("welcome.title", { name })} onOpenChange={onSeen} />
      <div className="flex min-w-0 flex-col gap-4 pt-4">
        <p className="text-sm text-fg-muted">{t(`welcome.value.${role}`)}</p>
        {film && <IntroVideo film={film} />}
        <ol className="shrink-0 divide-y divide-border overflow-hidden rounded-card border border-border">
          {openTourChain(role, closed).map((id, index) => (
            <li key={id} className="flex min-w-0 items-center gap-3 px-4 py-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-info-subtle text-sm font-semibold">
                {index + 1}
              </span>
              <span className="min-w-0 text-sm font-medium">{t(`steps.${id}.title`)}</span>
            </li>
          ))}
        </ol>
        <div className="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t border-border bg-surface py-3">
          <Button variant="ghost" label={t("welcome.later")} onClick={onSeen} />
          <Button
            variant="primary"
            label={t("welcome.start")}
            onClick={() => {
              onSeen();
              startTour(role);
            }}
          />
        </div>
      </div>
    </Dialog>
  );
}
