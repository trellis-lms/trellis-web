"use client";

import type { ComponentProps, ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Selector } from "@astryxdesign/core/Selector";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import {
  INSTRUCTOR_CAPABILITIES,
  INSTRUCTOR_OUTCOMES,
  INSTRUCTOR_PERSONAS,
  TEACHING_CONTEXTS,
} from "@/entities/instructor/model/instructor.constants";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { WORKBOOK_ROUTES } from "@/shared/constants/routes/workbook.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { usePathname } from "@/i18n/navigation";
import { isFocusPath } from "@/shared/navigation/appAreas.utils";
import { cn } from "@/ui/lib/cn";
import { SCREEN_STATES } from "@/ui/layout/PageShell";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { CLASS_CLOCKS } from "@/entities/instructor/groups/teachingGroups.constants";
import { useInstructorPreview } from "./InstructorPreviewContext";

type EnvironmentProps = {
  children: ReactNode;
  messages: ComponentProps<typeof InternationalizationProvider>["messages"];
};
export function InstructorPreviewEnvironment({ children, messages }: EnvironmentProps) {
  const locale = useLocale();
  return (
    <InternationalizationProvider locale={locale} messages={messages}>
      <Workspace>{children}</Workspace>
    </InternationalizationProvider>
  );
}
function Workspace({ children }: { children: ReactNode }) {
  const t = useTranslations("instructor");
  const tTeaching = useTranslations("teaching");
  const preview = useInstructorPreview();
  const pathname = usePathname();
  // A focus screen fills the flush panel, so the sample-data frame must pass the height down.
  const isFocus = isFocusPath(pathname);
  const courseRoute =
    pathname === STUDIO_ROUTES.studio ||
    pathname === STUDIO_ROUTES.studioHome ||
    pathname === STUDIO_ROUTES.studioSessions ||
    pathname === STUDIO_ROUTES.studioNewSession ||
    pathname.startsWith(`${STUDIO_ROUTES.studioSessions}/`) ||
    pathname === STUDIO_ROUTES.studioNewCourse ||
    pathname === STUDIO_ROUTES.studioQuestionImport ||
    pathname === STUDIO_ROUTES.studioResources ||
    preview.model.learningDocuments.some((item) => pathname === STUDIO_ROUTES.studioResource(item.id)) ||
    pathname === STUDIO_ROUTES.studioAssessments ||
    pathname === STUDIO_ROUTES.studioAttemptReviews ||
    preview.model.assessmentAttempts.some(
      (item) => pathname === STUDIO_ROUTES.studioAttemptReview(item.id),
    ) ||
    preview.model.courses.some((course) =>
      course.versioning.assessments.some(
        (item) => pathname === STUDIO_ROUTES.studioAssessmentPreview(item.id),
      ),
    ) ||
    pathname === STUDIO_ROUTES.studioLearners ||
    pathname === STUDIO_ROUTES.studioActivity ||
    preview.model.managedLearners.some((item) => pathname === STUDIO_ROUTES.studioLearner(item.id)) ||
    pathname === STUDIO_ROUTES.studioGrading ||
    preview.model.gradingSubmissions.some((item) => pathname === STUDIO_ROUTES.studioSubmission(item.id)) ||
    pathname === STUDIO_ROUTES.studioCohorts ||
    pathname === STUDIO_ROUTES.studioAssignments ||
    pathname === WORKBOOK_ROUTES.teaching ||
    preview.model.teachingCohorts.some((item) => pathname === STUDIO_ROUTES.studioCohort(item.id)) ||
    pathname === STUDIO_ROUTES.studioQuestionBank ||
    pathname === STUDIO_ROUTES.studioNewQuestion ||
    preview.model.questionBank.some((question) => pathname === STUDIO_ROUTES.studioQuestion(question.id)) ||
    preview.model.courses.some((record) =>
      [
        STUDIO_ROUTES.studioCourse(record.course.slug),
        STUDIO_ROUTES.studioPublish(record.course.slug),
        STUDIO_ROUTES.studioVersions(record.course.slug),
        ...record.versioning.assessments.map((item) => STUDIO_ROUTES.studioAssessment(item.id)),
      ].includes(pathname),
    );
  const denied = !instructorCan(preview.persona, INSTRUCTOR_CAPABILITIES.COURSE_READ);
  const restricted =
    preview.persona !== INSTRUCTOR_PERSONAS.INSTRUCTOR &&
    preview.persona !== INSTRUCTOR_PERSONAS.PERSONAL &&
    !courseRoute;
  const ownState = denied ? (
    <EmptyState title={t("states.denied")} description={t("states.deniedDescription")} />
  ) : restricted ? (
    <EmptyState title={t("states.notFound")} description={t("states.notFoundDescription")} />
  ) : preview.screen === SCREEN_STATES.LOADING ? (
    <Skeleton className="h-80 w-full rounded-card" />
  ) : preview.screen === SCREEN_STATES.EMPTY ? (
    <EmptyState title={t("states.empty")} description={t("states.emptyDescription")} />
  ) : preview.screen === SCREEN_STATES.NOT_FOUND ? (
    <EmptyState title={t("states.notFound")} description={t("states.notFoundDescription")} />
  ) : preview.screen === SCREEN_STATES.ERROR ? (
    <ErrorState
      title={t("states.error")}
      description={t("states.errorDescription")}
      retryLabel={t("retry")}
      onRetry={() => preview.setScreen(SCREEN_STATES.READY)}
    />
  ) : null;
  return (
    <div className={cn("flex min-w-0 flex-col gap-5", isFocus && "min-h-0 flex-1 gap-3 p-3")}>
      <p className="rounded-control border border-border bg-warning-subtle px-4 py-3 text-xs leading-relaxed">
        {preview.context === TEACHING_CONTEXTS.PERSONAL ? tTeaching("mockNotice") : t("banner")}
      </p>
      <details className="rounded-control border border-border bg-surface px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium">{t("scenarios")}</summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {preview.context === TEACHING_CONTEXTS.PERSONAL ? (
            <Selector
              label={tTeaching("classes.clock")}
              value={preview.classNow}
              options={[
                { value: CLASS_CLOCKS.INITIAL, label: tTeaching("classes.clockInitial") },
                { value: CLASS_CLOCKS.LATER, label: tTeaching("classes.clockLater") },
              ]}
              onChange={(value) => {
                if (Object.values(CLASS_CLOCKS).some((item) => item === value)) preview.setClassNow(value);
              }}
            />
          ) : null}
          <Selector
            label={tTeaching("context")}
            value={preview.context}
            options={Object.values(TEACHING_CONTEXTS).map((value) => ({
              value,
              label: tTeaching(`contexts.${value}`),
            }))}
            onChange={(value) => {
              const next = Object.values(TEACHING_CONTEXTS).find((item) => item === value);
              if (next) preview.setContext(next);
            }}
          />
          {preview.context === TEACHING_CONTEXTS.EXAMPLES ? (
            <Selector
              label={t("persona")}
              value={preview.persona}
              options={Object.values(INSTRUCTOR_PERSONAS).map((value) => ({
                value,
                label: t(`personas.${value}`),
              }))}
              onChange={(value) => {
                const found = Object.values(INSTRUCTOR_PERSONAS).find((item) => item === value);
                if (found) {
                  preview.setPersona(found);
                }
              }}
            />
          ) : null}
          <Selector
            label={t("screen")}
            value={preview.screen}
            options={Object.values(SCREEN_STATES).map((value) => ({
              value,
              label: t(`screenStates.${value}`),
            }))}
            onChange={(value) => {
              const found = Object.values(SCREEN_STATES).find((item) => item === value);
              if (found) {
                preview.setScreen(found);
              }
            }}
          />
          <Selector
            label={t("outcome")}
            value={preview.outcome}
            options={Object.values(INSTRUCTOR_OUTCOMES).map((value) => ({
              value,
              label: t(`outcomes.${value}`),
            }))}
            onChange={(value) => {
              const found = Object.values(INSTRUCTOR_OUTCOMES).find((item) => item === value);
              if (found) {
                preview.setOutcome(found);
              }
            }}
          />
        </div>
        <div className="mt-4">
          <CheckboxInput
            size="sm"
            label={t("groups.notificationFailure")}
            value={preview.notificationFailed}
            onChange={preview.setNotificationFailed}
          />
          <Button
            className="mt-3"
            size="sm"
            variant="secondary"
            label={t("groups.simulateMembers")}
            onClick={preview.membershipChanged}
          />
        </div>
        <Button
          className="mt-3"
          size="sm"
          variant="secondary"
          label={t("grading.revokeDelegation")}
          onClick={preview.revokeGradingDelegations}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            label={t("documents.revokeAssets")}
            onClick={() => preview.setAuthoringAssetsAvailable(false)}
          />
          <Button
            size="sm"
            variant="ghost"
            label={t("documents.restoreAssets")}
            onClick={() => preview.setAuthoringAssetsAvailable(true)}
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            label={t("sessions.sampleStart")}
            onClick={() => preview.setSessionInProgress(true)}
          />
          <Button
            size="sm"
            variant="secondary"
            label={t("sessions.sampleClear")}
            onClick={() => preview.setSessionInProgress(false)}
          />
        </div>
        <Button className="mt-4" variant="secondary" size="sm" label={t("reset")} onClick={preview.reset} />
      </details>
      <div
        key={`${preview.persona}:${preview.generation}`}
        className={cn(
          "min-w-0",
          isFocus && "flex min-h-0 flex-1 flex-col overflow-hidden rounded-card border border-border",
        )}
      >
        {ownState ?? children}
      </div>
    </div>
  );
}
