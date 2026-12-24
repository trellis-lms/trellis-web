"use client";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { RichTextRenderer } from "@/ui/editor/RichTextRenderer";
import type { RichAsset } from "@/ui/editor/richText.types";
import type { SessionSettings } from "@/entities/instructor/sessions/assessmentSession.types";
import { releasesAtHandIn } from "@/entities/instructor/sessions/assessmentSession.selectors";
import { SESSION_CHANNELS } from "@/entities/instructor/sessions/assessmentSession.constants";
import { formatDateTime, DATE_STYLES } from "@/shared/lib/format";

export function SessionSettingsPreview({
  settings,
  assets,
  participantNames,
  onClose,
}: {
  settings: SessionSettings;
  assets: RichAsset[];
  participantNames: string[];
  onClose: () => void;
}) {
  const t = useTranslations("instructor.sessions"),
    tRounds = useTranslations("examRounds.form"),
    tRich = useTranslations("richText"),
    locale = useLocale();
  const date = (value: string) =>
    Number.isFinite(Date.parse(value)) ? formatDateTime(value, locale, DATE_STYLES.MEDIUM) : t("noWindow");
  return (
    <Dialog
      isOpen
      purpose="info"
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogHeader title={t("previewSettings")} />
      <section className="min-w-0 space-y-4 p-5">
        <p className="text-xs text-fg-muted">{t("previewSettingsNote")}</p>
        <header className="space-y-2 border-b border-border pb-3">
          {settings.paperHeader ? (
            <p className="text-xs break-words text-fg-muted">{settings.paperHeader}</p>
          ) : null}
          <h2 className="text-xl font-semibold break-words">{settings.name || t("name")}</h2>
          <p className="text-sm break-words whitespace-pre-wrap">{settings.purpose}</p>
        </header>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <section>
            <dt className="text-xs text-fg-muted">{t("mode")}</dt>
            <dd>{t(settings.mode)}</dd>
          </section>
          <section>
            <dt className="text-xs text-fg-muted">{t("duration")}</dt>
            <dd>{settings.durationMinutes ?? t("unlimited")}</dd>
          </section>
          <section>
            <dt className="text-xs text-fg-muted">{t("attempts")}</dt>
            <dd>{settings.maxAttempts ?? t("unlimited")}</dd>
          </section>
          <section>
            <dt className="text-xs text-fg-muted">{t("scheduleSummary")}</dt>
            <dd>
              {settings.opensAt ? `${date(settings.opensAt)} → ${date(settings.closesAt)}` : t("noWindow")}
            </dd>
          </section>
          {SESSION_CHANNELS.map((channel) => (
            <section key={channel}>
              <dt className="text-xs text-fg-muted">{t(channel)}</dt>
              <dd>{t(settings.disclosure[channel])}</dd>
            </section>
          ))}
        </dl>
        {settings.requireFullScreen || settings.autoSubmitAfterLeaves !== null ? (
          <ul className="list-inside list-disc text-xs text-fg-muted">
            {settings.requireFullScreen ? <li>{t("requireFullScreenPreview")}</li> : null}
            {settings.autoSubmitAfterLeaves !== null ? (
              <li>{t("autoSubmitPreview", { count: settings.autoSubmitAfterLeaves })}</li>
            ) : null}
          </ul>
        ) : null}
        {releasesAtHandIn(settings) ? (
          <p className="text-xs text-fg-muted">{tRounds("releaseAtHandInNote")}</p>
        ) : null}
        {settings.hideIncorrectAnswers ? (
          <p className="text-xs text-fg-muted">{t("hideIncorrectNote")}</p>
        ) : null}
        <details className="rounded-control bg-canvas p-3 text-sm">
          <summary>{t("included", { count: participantNames.length })}</summary>
          <ul className="mt-2 max-h-40 list-inside list-disc overflow-y-auto">
            {participantNames.map((name, i) => (
              <li key={i}>{name}</li>
            ))}
          </ul>
        </details>
        <section className="min-w-0 border-t border-border pt-3">
          <h3 className="text-sm font-semibold">{t("notice")}</h3>
          <RichTextRenderer
            value={settings.notice}
            assets={assets}
            unavailableLabel={tRich("unavailableAsset")}
            tableLabel={tRich("table")}
          />
          <h3 className="text-sm font-semibold">{t("instructions")}</h3>
          <RichTextRenderer
            value={settings.instructions}
            assets={assets}
            unavailableLabel={tRich("unavailableAsset")}
            tableLabel={tRich("table")}
          />
        </section>
        <p className="text-xs text-fg-muted">{t("questionsHidden")}</p>
        <footer className="flex justify-end">
          <Button label={t("closePreview")} onClick={onClose} />
        </footer>
      </section>
    </Dialog>
  );
}
