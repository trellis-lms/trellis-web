"use client";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { LEARNER_IDENTITIES, LEARNER_PERSONAS } from "@/entities/learning/preview/learnerPreview.constants";
import { practiceLessonAvailable } from "@/entities/learning/personalization/personalization.selectors";
import { EVIDENCE_STATES as S } from "@/entities/learning/personalization/personalization.constants";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import { formatDateTime, formatNumber } from "@/shared/lib/format";
import { useLearnerPreview } from "../shared/LearnerPreviewContext";
export function LearnerEvidence({ skillId }: { skillId?: string }) {
  const t = useTranslations("learnerJourney"),
    locale = useLocale(),
    preview = useLearnerPreview();
  const ownerId = LEARNER_IDENTITIES[preview.persona].id;
  const skills = preview.model.skills.filter(
    (item) => item.ownerId === ownerId && (!skillId || item.id === skillId),
  );
  if (preview.persona === LEARNER_PERSONAS.NONE || (skillId && !skills.length))
    return <EmptyState title={t("unavailable")} description={t("unavailableNote")} />;
  return (
    <section className="min-w-0 space-y-6">
      <header>
        {skillId ? <Button size="sm" variant="ghost" label={t("evidence.back")} href={R.progress} /> : null}
        <h1 className="mt-2 text-2xl font-semibold">{t("evidence.title")}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("evidence.note")}</p>
      </header>
      {!skillId ? (
        <section className="border-b border-border pb-5">
          <h2 className="text-lg font-semibold">{t("evidence.completion")}</h2>
          <ul className="mt-4 space-y-4">
            {preview.model.courses
              .filter((item) => item.learnerId === ownerId)
              .map((item) => (
                <li key={item.slug}>
                  <ProgressBar label={item.title} value={item.progress} />
                  <p className="mt-1 text-xs text-fg-muted">
                    {t("evidence.completionValue", { value: formatNumber(item.progress, locale) })}
                  </p>
                </li>
              ))}
          </ul>
          <h2 className="mt-5 text-lg font-semibold">{t("evidence.official")}</h2>
          <p className="mt-2 text-xs text-fg-muted">{t("evidence.releaseNote")}</p>
          <ul className="mt-3 divide-y divide-border">
            {preview.model.officialResults
              .filter((item) => item.learnerId === ownerId)
              .map((item) => (
                <li key={`${item.courseSlug}:${item.title}`} className="py-3 text-sm">
                  {item.title}
                  <p className="mt-1 font-medium">
                    {t("evidence.score", {
                      score: formatNumber(item.score, locale),
                      max: formatNumber(item.max, locale),
                    })}
                  </p>
                </li>
              ))}
          </ul>
        </section>
      ) : null}
      <section>
        <h2 className="text-lg font-semibold">{t("evidence.skills")}</h2>
        <ul className="mt-2 divide-y divide-border">
          {skills.map((skill) => {
            const course = preview.model.courses.find((item) => item.slug === skill.courseSlug);
            const readable =
              course &&
              practiceLessonAvailable(preview.model, preview.persona, preview.access, course, skill.lessonId);
            return (
              <li key={skill.id} className="space-y-3 py-5">
                <h3 className="font-medium">{readable ? skill.name : t("unavailable")}</h3>
                <p className="text-sm text-fg-muted">{readable ? skill.objective : t("unavailableNote")}</p>
                <p className="text-sm font-medium">{t(`evidence.states.${skill.state}`)}</p>
                {readable && skill.range && skill.state !== S.INSUFFICIENT ? (
                  <p className="text-sm">
                    {t("evidence.range", { low: skill.range[0], high: skill.range[1] })}
                  </p>
                ) : null}
                <p className="text-xs text-fg-muted">
                  {t("evidence.count", { count: skill.count, date: formatDateTime(skill.updatedAt, locale) })}
                </p>
                {readable ? (
                  <>
                    <details>
                      <summary className="cursor-pointer text-sm text-fg-brand">
                        {t("evidence.details")}
                      </summary>
                      <ul className="mt-3 list-inside list-disc space-y-2 text-sm text-fg-muted">
                        {skill.evidence.length ? (
                          skill.evidence.map((text) => <li key={text}>{text}</li>)
                        ) : (
                          <li>{t("evidence.noData")}</li>
                        )}
                      </ul>
                    </details>
                    <section className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        label={t("evidence.practice")}
                        href={R.lesson(skill.courseSlug, skill.lessonId)}
                      />
                      {!skillId ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          label={t("evidence.details")}
                          href={R.skill(skill.id)}
                        />
                      ) : null}
                    </section>
                  </>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>
      <p className="rounded-control bg-info-subtle p-4 text-sm leading-relaxed text-fg-muted">
        {t("officialNote")}
      </p>
    </section>
  );
}
