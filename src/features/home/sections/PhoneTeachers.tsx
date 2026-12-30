"use client";

import { useTranslations } from "next-intl";
import { useAreaSwitches } from "@/entities/appConfig/appConfig.queries";
import { Link } from "@/i18n/navigation";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { isRouteOpen } from "@/shared/navigation/appAreas.utils";
import { TeacherOnlyGate } from "../components/TeacherOnlyGate";
import { useIsVideoStudyOffered } from "../hooks/useIsVideoStudyOffered";

const TITLE_ID = "home-phone-teachers-title";

const FACTS = [
  { key: "invite", value: "inviteValue", needs: STUDIO_ROUTES.studioNewCohort },
  { key: "grading", value: "gradingValue", needs: STUDIO_ROUTES.studioSessions },
  { key: "scores", value: "scoresValue", needs: STUDIO_ROUTES.studioSessions },
] as const;

/** Three facts for teachers and the way to a first class; a fact about a closed area is left out. */
export function PhoneTeachers() {
  const t = useTranslations("home.phone.teach");
  const { closed } = useAreaSwitches();
  const isVideoOn = useIsVideoStudyOffered();
  const facts = FACTS.filter((fact) => isRouteOpen(fact.needs, closed));
  if (facts.length === 0) return null;
  return (
    <section aria-labelledby={TITLE_ID} className="bg-surface-warm px-5 py-11">
      <h2 id={TITLE_ID} className="text-3xl leading-tight font-bold tracking-tight text-balance text-fg">
        {isVideoOn ? t("title") : t("titleNoVideo")}
      </h2>
      <dl className="mt-5 divide-y divide-border overflow-hidden rounded-dialog bg-surface">
        {facts.map(({ key, value }) => (
          <div key={key} className="flex items-center justify-between gap-4 px-4 py-4">
            <dt className="font-medium text-fg">{t(key)}</dt>
            <dd className="text-right text-sm font-semibold text-success">{t(value)}</dd>
          </div>
        ))}
      </dl>
      {isRouteOpen(STUDIO_ROUTES.studioNewCohort, closed) ? (
        <div className="[&_button]:min-h-11">
          <TeacherOnlyGate>
            <Link
              href={STUDIO_ROUTES.studioNewCohort}
              className="mt-3 inline-flex min-h-11 items-center font-semibold text-fg-brand"
            >
              {t("cta")}
            </Link>
          </TeacherOnlyGate>
        </div>
      ) : null}
    </section>
  );
}
