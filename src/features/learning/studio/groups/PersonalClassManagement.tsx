"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Avatar } from "@astryxdesign/core/Avatar";
import {
  CLASS_INVITATION_STATES as I,
  PERSONAL_CLASS_ACTIONS as A,
} from "@/entities/instructor/groups/teachingGroups.constants";
import type { PersonalClassCommand, TeachingCohort } from "@/entities/instructor/groups/teachingGroups.types";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { formatDateTime } from "@/shared/lib/format";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";

export function PersonalClassManagement({ group, onEdit }: { group: TeachingCohort; onEdit: () => void }) {
  const t = useTranslations("teaching.classes");
  const tErrors = useTranslations("instructor.errors");
  const locale = useLocale();
  const preview = useInstructorPreview();
  const [error, setError] = useState<InstructorError | null>(null);
  const [confirm, setConfirm] = useState<PersonalClassCommand | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);
  if (!group.personal) return null;
  const personal = group.personal;
  const fields = { cohortId: group.id, expectedRevision: group.revision };
  function run(command: PersonalClassCommand) {
    const result = preview.applyPersonalClass(command, preview.generation);
    if (result.ok) {
      setError(null);
      setConfirm(null);
    } else setError(result.error);
  }
  return (
    <>
      <section className="space-y-4 rounded-card border border-border bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">{t("details")}</h2>
          <span className="text-xs text-fg-muted">{t(personal.archived ? "archived" : "active")}</span>
        </div>
        {personal.description ? <p className="text-sm text-fg-muted">{personal.description}</p> : null}
        <p className="text-sm text-fg-muted">
          {personal.courseSlug
            ? preview.model.courses.find((item) => item.course.slug === personal.courseSlug)?.course.title
            : t("withoutCourse")}
        </p>
        {!personal.archived ? (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" label={t("edit")} onClick={onEdit} />
            <Button
              variant="ghost"
              size="sm"
              label={t("archive")}
              onClick={() => setConfirm({ kind: A.ARCHIVE, ...fields })}
            />
          </div>
        ) : (
          <p className="text-sm text-fg-muted">{t("archiveNote")}</p>
        )}
      </section>
      <section className="space-y-4 rounded-card border border-border bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">{t("invitations")}</h2>
          <Button
            variant="secondary"
            size="sm"
            label={t("invite")}
            isDisabled={personal.archived}
            onClick={() => run({ kind: A.INVITE, ...fields })}
          />
        </div>
        <p className="text-sm text-fg-muted">{t("inviteNote")}</p>
        {!personal.invitations.length ? (
          <p className="text-sm text-fg-subtle">{t("noInvitations")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {personal.invitations.map((invite) => {
              const state =
                invite.state === I.PENDING && invite.expiresAt <= preview.classNow ? I.EXPIRED : invite.state;
              return (
                <li key={invite.id} className="space-y-2 py-3">
                  <p className="text-sm font-medium">{t(`invitationStates.${state}`)}</p>
                  <p className="text-xs text-fg-muted">
                    {t("expires", { date: formatDateTime(invite.expiresAt, locale) })}
                  </p>
                  <code className="block rounded-control bg-canvas p-2 text-xs break-all">{invite.code}</code>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      label={t(copied === invite.id ? "copied" : "copyCode")}
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(invite.code);
                          setCopied(invite.id);
                          setCopyFailed(false);
                        } catch {
                          setCopied(null);
                          setCopyFailed(true);
                        }
                      }}
                    />
                    {state === I.PENDING ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        label={t("revoke")}
                        onClick={() => run({ kind: A.REVOKE_INVITE, ...fields, invitationId: invite.id })}
                      />
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <section className="space-y-4 rounded-card border border-border bg-surface p-5">
        <h2 className="font-semibold">{t("members", { count: group.members.length })}</h2>
        {!group.members.length ? (
          <p className="text-sm text-fg-muted">{t("noMembers")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {group.members.map((member) => (
              <li key={member.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="flex items-center gap-3">
                  <Avatar name={member.name} size="sm" />
                  <span className="text-sm">{member.name}</span>
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  label={t("remove")}
                  isDisabled={personal.archived}
                  onClick={() => setConfirm({ kind: A.REMOVE_MEMBER, ...fields, memberId: member.id })}
                />
              </li>
            ))}
          </ul>
        )}
        {personal.formerMembers.length ? (
          <details>
            <summary className="cursor-pointer text-sm text-fg-muted">{t("formerMembers")}</summary>
            <p className="mt-3 text-xs text-fg-muted">{t("retainedHistory")}</p>
            <ul>
              {personal.formerMembers.map((member, index) => (
                <li key={`${member.id}:${index}`} className="py-2 text-sm">
                  {member.name}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </section>
      {copyFailed ? (
        <p role="status" className="text-sm text-fg-muted">
          {t("copyUnavailable")}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {tErrors(error)}
        </p>
      ) : null}
      <Dialog
        isOpen={confirm !== null}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
        purpose="required"
      >
        <DialogHeader title={t(confirm?.kind === A.ARCHIVE ? "archive" : "remove")} />
        <div className="space-y-4 p-5">
          <p className="text-sm text-fg-muted">{t("retainedHistory")}</p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" label={t("cancel")} onClick={() => setConfirm(null)} />
            <Button
              variant="destructive"
              label={t("confirm")}
              onClick={() => {
                if (confirm) run(confirm);
              }}
            />
          </div>
          {error ? (
            <p role="alert" className="text-sm text-danger">
              {tErrors(error)}
            </p>
          ) : null}
        </div>
      </Dialog>
    </>
  );
}
