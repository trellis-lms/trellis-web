"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Switch } from "@astryxdesign/core/Switch";
import { CLASS_ERROR_MESSAGES } from "@/entities/classes/classes.constants";
import { useClassMembers, useRemoveMember } from "@/entities/classes/classes.queries";
import type { ClassMember, ClassView } from "@/entities/classes/classes.types";
import type { Locale } from "@/i18n/routing";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { formatDateTime } from "@/shared/lib/format";

/**
 * The students of the class in the order they joined. Former members show on request with when they
 * left; removing keeps everything the student did.
 */
export function LiveClassRoster({ teachingClass }: { teachingClass: ClassView }) {
  const t = useTranslations("teaching.classes"),
    tRoot = useTranslations(),
    locale = useLocale() as Locale,
    toast = useAppToast();
  const [showFormer, setShowFormer] = useState(false),
    [removing, setRemoving] = useState<ClassMember | null>(null);
  const members = useClassMembers(teachingClass.id, showFormer),
    remove = useRemoveMember();
  const rows = members.data?.pages.flatMap((page) => page.items) ?? [];
  const errorText = (error: unknown) =>
    getApiErrorMessage(error, tRoot, { codeMessages: CLASS_ERROR_MESSAGES });

  return (
    <section className="min-w-0 space-y-3" aria-labelledby="class-students">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="class-students" className="text-lg font-semibold">
          {t("students", { count: teachingClass.studentCount ?? 0 })}
        </h2>
        <Switch label={t("live.showFormer")} value={showFormer} onChange={setShowFormer} />
      </div>
      {remove.error ? (
        <p role="alert" className="text-sm text-danger">
          {errorText(remove.error)}
        </p>
      ) : null}
      {members.isPending ? (
        <Skeleton height={120} />
      ) : members.isError ? (
        <div role="alert" className="flex flex-col items-start gap-2">
          <p className="text-sm text-danger">{errorText(members.error)}</p>
          <Button
            variant="secondary"
            size="sm"
            label={t("live.retry")}
            onClick={() => void members.refetch()}
          />
        </div>
      ) : rows.length ? (
        <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
          {rows.map((member, index) => (
            <li
              // A student who left and came back has two rows.
              key={`${member.studentId}:${member.joinedAt}:${index}`}
              className="flex min-w-0 flex-wrap items-center justify-between gap-3 px-4 py-3"
            >
              <span className="flex min-w-0 items-center gap-3">
                <Avatar name={member.name} size="sm" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">
                    {member.name || t("live.someone")}
                  </span>
                  <span className="block text-xs text-fg-muted">
                    {member.removedAt
                      ? t("live.leftOn", { date: formatDateTime(member.removedAt, locale) })
                      : t("live.joinedOn", { date: formatDateTime(member.joinedAt, locale) })}
                  </span>
                </span>
              </span>
              {member.removedAt || teachingClass.archived ? null : (
                <Button variant="ghost" size="sm" label={t("remove")} onClick={() => setRemoving(member)} />
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-card border border-dashed border-border p-5 text-sm text-fg-muted">
          {teachingClass.archived ? t("live.noMembersArchived") : t("live.noMembers")}
        </p>
      )}
      {members.hasNextPage ? (
        <Button
          variant="secondary"
          size="sm"
          label={t("live.loadMore")}
          isLoading={members.isFetchingNextPage}
          onClick={() => void members.fetchNextPage()}
        />
      ) : null}

      <Dialog
        isOpen={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
        purpose="required"
      >
        <DialogHeader title={t("remove")} />
        <div className="space-y-4 p-5">
          <p className="text-sm font-medium break-words">{removing?.name}</p>
          <p className="text-sm text-fg-muted">{t("live.removeConfirm")}</p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" label={t("cancel")} onClick={() => setRemoving(null)} />
            <Button
              variant="destructive"
              label={t("remove")}
              isLoading={remove.isPending}
              onClick={() => {
                if (!removing) return;
                remove.mutate(
                  { id: teachingClass.id, studentId: removing.studentId },
                  {
                    onSuccess: () => toast({ body: t("live.removed", { name: removing.name }) }),
                    onSettled: () => setRemoving(null),
                  },
                );
              }}
            />
          </div>
        </div>
      </Dialog>
    </section>
  );
}
