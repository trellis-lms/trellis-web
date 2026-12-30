import { useTranslations } from "next-intl";
import { ModeCard } from "./ModeCard";
import { Waveform } from "./Waveform";

/** Says what shadowing looks like. An illustration, and labelled as one: nothing is recorded here. */
export function RepeatCard() {
  const t = useTranslations("home.phone.modes.repeat");
  return (
    <ModeCard title={t("title")} body={t("body")} className="bg-tint-rose">
      <p className="text-sm text-fg">{t("speaker")}</p>
      <Waveform barClassName="bg-brand" />
      <p className="text-sm text-fg">{t("you")}</p>
      <Waveform phase={0.4} barClassName="bg-danger" />
      <p className="text-sm text-fg">{t("note")}</p>
    </ModeCard>
  );
}
