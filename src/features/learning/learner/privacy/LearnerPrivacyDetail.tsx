"use client";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { LEARNER_IDENTITIES, LEARNER_PERSONAS } from "@/entities/learning/preview/learnerPreview.constants";
import { LEARNER_PRIVACY_STATES as S } from "@/entities/learning/privacy/privacy.constants";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import { formatDateTime } from "@/shared/lib/format";
import { useLearnerPreview } from "../shared/LearnerPreviewContext";
export function LearnerPrivacyDetail({ requestId }: { requestId: string }) {
  const t = useTranslations("learnerPrivacy"),
    locale = useLocale(),
    preview = useLearnerPreview();
  const item = preview.model.privacyRequests.find(
    (item) => item.id === requestId && item.ownerId === LEARNER_IDENTITIES[preview.persona].id,
  );
  if (!item || preview.persona === LEARNER_PERSONAS.NONE)
    return <EmptyState title={t("unavailable")} description={t("unavailableNote")} />;
  return (
    <section className="min-w-0 space-y-5">
      <header>
        <Button label={t("back")} variant="ghost" size="sm" href={R.privacy} />
        <h1 className="mt-2 text-2xl font-semibold">{t(`kinds.${item.kind}`)}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t(`scopes.${item.scope}`)}</p>
      </header>
      <section className="rounded-control bg-info-subtle p-4">
        <h2 className="text-base font-semibold">{t(`states.${item.state}`)}</h2>
        <p className="mt-2 text-sm leading-relaxed">{t(`stateNotes.${item.state}`)}</p>
      </section>
      <p className="text-sm text-fg-muted">{t("policy")}</p>
      {item.state === S.HOLD ? (
        <p className="rounded-control bg-warning-subtle p-4 text-sm">{t("retention")}</p>
      ) : null}
      {item.note ? (
        <section>
          <h2 className="text-sm font-semibold">{t("note")}</h2>
          <p className="mt-2 text-sm break-words whitespace-pre-wrap">{item.note}</p>
        </section>
      ) : null}
      <section>
        <h2 className="text-lg font-semibold">{t("timeline")}</h2>
        <ol className="mt-3 divide-y divide-border">
          {item.timeline.map((entry, index) => (
            <li key={`${entry.state}:${index}`} className="space-y-1 py-4">
              <p className="text-sm font-medium">{t(`states.${entry.state}`)}</p>
              <p className="text-xs text-fg-muted">{formatDateTime(entry.at, locale)}</p>
            </li>
          ))}
        </ol>
      </section>
    </section>
  );
}
