"use client";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { useAuthenticatedUser } from "@/features/auth/shared/AuthenticatedUserContext";
import { useCan } from "@/entities/auth/auth.queries";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { isOverviewAvailable } from "@/entities/overview/overview.utils";
import { useOverview } from "@/entities/overview/overview.queries";
import { OVERVIEW_STATES, OVERVIEW_STATE_PARAM } from "@/entities/overview/overview.constants";
import { PageShell } from "@/ui/layout/PageShell";
import { screenStateOf } from "@/shared/lib/screenState";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { OverviewSection } from "../sections/OverviewSection";
import { OverviewStatusLine } from "../sections/OverviewStatusLine";
import { OverviewAgenda } from "../sections/OverviewAgenda";
import {
  LearningOverview,
  TeachingOverview,
  LearningOnboarding,
  TeachingOnboarding,
} from "../sections/OverviewAreaCards";
import { OverviewRoles } from "../sections/OverviewRoles";

export function OverviewPage() {
  const t = useTranslations("overview");
  const me = useAuthenticatedUser();
  const params = useSearchParams();
  const enabled = isOverviewAvailable();
  // Same rule as AdminNavigationLink; TL-125 replaces both with the admin portal permission.
  const { can } = useCan();
  const requested = params.get(OVERVIEW_STATE_PARAM);
  const state = Object.values(OVERVIEW_STATES).find((value) => value === requested) ?? OVERVIEW_STATES.READY;
  const query = useOverview(me?.id ?? "", state, enabled && Boolean(me) && state !== OVERVIEW_STATES.LOADING);
  const data = query.data;
  const retry = () => void query.refetch();
  const newUser =
    data &&
    data.learning.courseCount === 0 &&
    data.learning.classes === 0 &&
    data.teaching.draft + data.teaching.published + data.teaching.archived + data.teaching.classes === 0;
  return (
    <PageShell
      title={t("greeting", { name: me?.displayName ?? t("title") })}
      description={enabled ? t("mockNotice") : t("unavailable")}
      actions={
        <>
          <Button href={LEARNING_ROUTES.learn} label={t("openLearning")} />
          <Button href={STUDIO_ROUTES.studioHome} label={t("openTeaching")} />
        </>
      }
      bodyClassName="flex flex-col gap-6"
    >
      {enabled ? (
        <>
          <OverviewSection title={t("title")} state={screenStateOf(query)} onRetry={retry} empty={null}>
            {data ? <OverviewStatusLine overview={data} /> : null}
          </OverviewSection>
          {newUser ? (
            <section className="rounded-card bg-info-subtle p-6">
              <h2 className="text-xl font-semibold">{t("welcome")}</h2>
              <p className="mt-2 text-sm text-fg-muted">{t("welcomeDescription")}</p>
            </section>
          ) : null}
          <OverviewSection
            title={t("today")}
            state={screenStateOf(query, { isEmpty: data?.agenda.length === 0 })}
            onRetry={retry}
            empty={<p className="text-sm text-fg-muted">{t("emptyAgenda")}</p>}
          >
            {data ? <OverviewAgenda items={data.agenda} /> : null}
          </OverviewSection>
          <div className="grid gap-4 lg:grid-cols-2">
            <OverviewSection
              title={t("areas.learning")}
              state={screenStateOf(query, {
                isEmpty: data?.learning.courseCount === 0 && data.learning.classes === 0,
              })}
              onRetry={retry}
              empty={<LearningOnboarding />}
            >
              {data ? <LearningOverview data={data.learning} /> : null}
            </OverviewSection>
            <OverviewSection
              title={t("areas.teaching")}
              state={screenStateOf(query, {
                isEmpty:
                  data !== undefined &&
                  data.teaching.draft +
                    data.teaching.published +
                    data.teaching.archived +
                    data.teaching.classes ===
                    0,
              })}
              onRetry={retry}
              empty={<TeachingOnboarding />}
            >
              {data ? <TeachingOverview data={data.teaching} /> : null}
            </OverviewSection>
          </div>
          <OverviewRoles userId={me?.id ?? ""} state={state} enabled={enabled && Boolean(me)} />
        </>
      ) : null}
      {can(PERMISSIONS.NOTIFICATION_MANAGE) ? (
        <section className="space-y-3 rounded-card border border-border p-6">
          <h2 className="text-lg font-semibold">{t("admin")}</h2>
          <p className="text-sm text-fg-muted">{t("adminDescription")}</p>
          <Button href={SITE_ROUTES.admin} label={t("openAdmin")} />
        </section>
      ) : null}
    </PageShell>
  );
}
