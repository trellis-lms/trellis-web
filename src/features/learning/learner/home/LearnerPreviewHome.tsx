"use client";
import { PersonalToday } from "../../shared/personalPrep/PersonalToday";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { useAuthenticatedUser } from "@/features/auth/shared/AuthenticatedUserContext";
import { LEARNER_IDENTITIES, LEARNER_PERSONAS } from "@/entities/learning/preview/learnerPreview.constants";
import { useLearnerPreview } from "../shared/LearnerPreviewContext";
import { LearnerRecommendations } from "../personal/LearnerRecommendations";
import { LearnerCourseCollection } from "../shared/LearnerCourseCollection";
import { PersonalClassEnrollment } from "../courses/PersonalClassEnrollment";
const ConnectedAssessments = dynamic(() =>
  import("../../shared/assessment/LearnerAssessmentRuntime").then((m) => m.LearnerAssessmentRuntime),
);
export function LearnerPreviewHome() {
  const t = useTranslations("learnerPractice"),
    preview = useLearnerPreview();
  const actor = LEARNER_IDENTITIES[preview.persona];
  const user = useAuthenticatedUser();
  const displayName =
    preview.persona === LEARNER_PERSONAS.MAIN ? (user?.displayName ?? actor.name) : actor.name;
  const preferences = preview.model.preferences[actor.id];
  const consentValues = [
    ["personalization", preferences?.personalization],
    ["voice", preferences?.voice],
    ["tutorHistory", preferences?.tutorHistory],
  ] as const;
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-card bg-info-subtle p-5 sm:p-6">
        <Avatar name={displayName} size="lg" />
        <div className="min-w-0">
          <p className="text-sm text-fg-brand">{t("welcome", { name: displayName })}</p>
          <h1 className="mt-1 text-2xl font-semibold">{t("homeTitle")}</h1>
          <p className="mt-2 text-sm text-fg-muted">{t("homeNote")}</p>
        </div>
      </header>
      <PersonalToday />
      <PersonalClassEnrollment />
      <ConnectedAssessments />
      <LearnerRecommendations compact />
      <LearnerCourseCollection />
      <section className="rounded-card border border-border bg-canvas p-5">
        <h2 className="text-lg font-semibold">{t("privacyTitle")}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-fg-muted">{t("privacyNote")}</p>
        <dl className="mt-4 grid gap-4 sm:grid-cols-3">
          {consentValues.map(([key, value]) => (
            <div key={key}>
              <dt className="text-xs text-fg-muted">{t(`consents.${key}`)}</dt>
              <dd className="mt-1 text-sm font-medium">{t(value ? "enabled" : "disabled")}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
