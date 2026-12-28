"use client";
import { TOUR_TARGETS } from "@/features/onboarding/shared/onboarding.constants";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useIsAreaOpen } from "@/entities/appConfig/appConfig.queries";
import { CLASS_ERROR_CODES, CLASS_ERROR_MESSAGES } from "@/entities/classes/classes.constants";
import { archiveBlockersOf } from "@/entities/classes/classes.mappers";
import { useArchiveClass, useRestoreClass, useTeachingClass } from "@/entities/classes/classes.queries";
import type { ClassView } from "@/entities/classes/classes.types";
import { tileTone } from "@/features/learning/shared/tileTone";
import { isLiveChallengeMocked, isVideoLessonsMocked } from "@/mocks/domains";
import { ApiError, isMissingResource } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { AREA_SWITCHES } from "@/shared/lib/featureFlags";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { TrailName } from "@/shared/navigation/TrailName";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { Archive, ArrowLeft, PenLine, RotateCcw } from "@/ui/icons/lucide";
import { ServerClassChallenges } from "../../liveChallenge/ServerClassChallenges";
import { LiveClassInvites } from "./LiveClassInvites";
import { LiveClassPosts } from "./LiveClassPosts";
import { LiveClassRoster } from "./LiveClassRoster";
import { LiveClassVideoLessons } from "./LiveClassVideoLessons";

const ACTIONS = { ARCHIVE: "archive", RESTORE: "restore" } as const;
type Action = (typeof ACTIONS)[keyof typeof ACTIONS];

/** One class on the server: its posts, who is in it, its video lessons and how to bring people in. */
export function LiveClassDetail({
  classId,
  onEdit,
}: {
  classId: string;
  onEdit: (value: ClassView) => void;
}) {
  const t = useTranslations("teaching.classes"),
    tRoot = useTranslations();
  const teachingClass = useTeachingClass(classId);

  if (teachingClass.isPending)
    return (
      <div role="status" aria-label={t("live.loading")} className="flex flex-col gap-4">
        <Skeleton height={120} />
        <Skeleton height={200} />
      </div>
    );
  if (teachingClass.isError) {
    if (isMissingResource(teachingClass.error))
      return (
        <EmptyState
          title={t("live.unavailable")}
          description={t("live.unavailableNote")}
          actions={<Button variant="secondary" label={t("title")} href={STUDIO_ROUTES.studioCohorts} />}
        />
      );
    return (
      <ErrorState
        title={t("live.loadFailed")}
        description={getApiErrorMessage(teachingClass.error, tRoot, { codeMessages: CLASS_ERROR_MESSAGES })}
        retryLabel={t("live.retry")}
        onRetry={() => void teachingClass.refetch()}
      />
    );
  }
  return <ClassScreen teachingClass={teachingClass.data} onEdit={() => onEdit(teachingClass.data)} />;
}

function ClassScreen({ teachingClass, onEdit }: { teachingClass: ClassView; onEdit: () => void }) {
  const t = useTranslations("teaching.classes"),
    tRoot = useTranslations(),
    toast = useAppToast();
  const [confirm, setConfirm] = useState<Action | null>(null);
  const archive = useArchiveClass(),
    restore = useRestoreClass();
  const hasVideo = useIsAreaOpen(AREA_SWITCHES.VIDEO);
  const isExamsOpen = useIsAreaOpen(AREA_SWITCHES.EXAMS);
  const running = confirm === ACTIONS.ARCHIVE ? archive : restore;
  const blockers = ApiError.is(archive.error, CLASS_ERROR_CODES.ARCHIVE_BLOCKED)
    ? archiveBlockersOf(archive.error.body)
    : [];

  function close() {
    setConfirm(null);
    archive.reset();
    restore.reset();
  }
  function run() {
    const input = { id: teachingClass.id, version: teachingClass.version ?? 0 };
    const onSuccess = () => {
      toast({ body: t(confirm === ACTIONS.ARCHIVE ? "live.archivedDone" : "live.restoredDone") });
      close();
    };
    if (confirm === ACTIONS.ARCHIVE) archive.mutate(input, { onSuccess });
    else restore.mutate(input, { onSuccess });
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <TrailName name={teachingClass.name} />
      <span className="self-start">
        <Button
          size="sm"
          variant="ghost"
          icon={<Icon icon={ArrowLeft} size="sm" />}
          label={t("title")}
          href={STUDIO_ROUTES.studioCohorts}
        />
      </span>

      <header className="flex min-w-0 flex-col gap-5 rounded-card border border-border bg-surface p-5 md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <span
            aria-hidden
            className={`flex size-14 shrink-0 items-center justify-center rounded-card text-lg font-semibold ${tileTone(teachingClass.id)}`}
          >
            {Array.from(teachingClass.name).slice(0, 2).join("").toLocaleUpperCase()}
          </span>
          <div className="min-w-0 space-y-2">
            <h1 className="text-2xl font-semibold break-words">{teachingClass.name}</h1>
            <p className="text-sm break-words text-fg-muted">
              {teachingClass.description || t("noDescription")}
            </p>
            <div className="flex flex-wrap gap-2">
              <Badge
                variant={teachingClass.archived ? "warning" : "success"}
                label={t(teachingClass.archived ? "archived" : "active")}
              />
            </div>
            {teachingClass.teacherName ? (
              <p className="text-xs text-fg-muted">{t("teacher", { name: teachingClass.teacherName })}</p>
            ) : null}
          </div>
        </div>
        {teachingClass.archived ? null : (
          <div className="flex flex-wrap gap-2 md:justify-end">
            <Button
              variant="secondary"
              icon={<Icon icon={PenLine} size="sm" />}
              label={t("edit")}
              onClick={onEdit}
            />
          </div>
        )}
      </header>

      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          <LiveClassPosts teachingClass={teachingClass} />
          {isLiveChallengeMocked() || !isExamsOpen ? null : (
            <ServerClassChallenges classId={teachingClass.id} isReadOnly={Boolean(teachingClass.archived)} />
          )}
          <LiveClassRoster teachingClass={teachingClass} />
          {isVideoLessonsMocked() || !hasVideo ? null : <LiveClassVideoLessons classId={teachingClass.id} />}
        </div>
        <aside className="min-w-0 space-y-4 lg:sticky lg:top-4 lg:self-start">
          <div id={TOUR_TARGETS.INVITE} className="rounded-card">
            <LiveClassInvites teachingClass={teachingClass} />
          </div>
          {teachingClass.archived ? (
            <div className="space-y-3 rounded-card border border-border bg-surface p-4">
              <p className="text-xs text-fg-muted">{t("archiveNote")}</p>
              <Button
                variant="secondary"
                size="sm"
                icon={<Icon icon={RotateCcw} size="sm" />}
                label={t("restore")}
                onClick={() => setConfirm(ACTIONS.RESTORE)}
              />
            </div>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              icon={<Icon icon={Archive} size="sm" />}
              label={t("archive")}
              onClick={() => setConfirm(ACTIONS.ARCHIVE)}
            />
          )}
        </aside>
      </div>

      <Dialog
        isOpen={confirm !== null}
        onOpenChange={(open) => {
          if (!open) close();
        }}
        purpose="required"
      >
        {confirm ? (
          <>
            <DialogHeader title={t(confirm)} />
            <div className="space-y-4 p-5">
              {blockers.length ? (
                <>
                  <p className="text-sm text-fg-muted">{t("archiveBlocked")}</p>
                  <ul className="max-h-60 divide-y divide-border overflow-y-auto rounded-card border border-border">
                    {blockers.map((blocker, index) => (
                      <li
                        key={`${blocker.kind}:${index}`}
                        className="px-3 py-2 text-sm font-medium break-words"
                      >
                        {blocker.name}
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="text-sm text-fg-muted">{t(`${confirm}Confirm`)}</p>
              )}
              {running.error && !blockers.length ? (
                <p role="alert" className="text-sm text-danger">
                  {getApiErrorMessage(running.error, tRoot, { codeMessages: CLASS_ERROR_MESSAGES })}
                </p>
              ) : null}
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="secondary" label={t(blockers.length ? "close" : "cancel")} onClick={close} />
                {blockers.length ? null : (
                  <Button
                    variant={confirm === ACTIONS.RESTORE ? "primary" : "destructive"}
                    label={t(confirm)}
                    isLoading={running.isPending}
                    onClick={run}
                  />
                )}
              </div>
            </div>
          </>
        ) : null}
      </Dialog>
    </div>
  );
}
