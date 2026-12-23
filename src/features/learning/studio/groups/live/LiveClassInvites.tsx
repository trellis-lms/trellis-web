"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import {
  CLASS_ERROR_MESSAGES,
  INVITE_STATUS,
  INVITE_STATUS_KEYS,
} from "@/entities/classes/classes.constants";
import { useClassInvites, useCreateInvite, useRevokeInvite } from "@/entities/classes/classes.queries";
import type { ClassInvite, ClassView } from "@/entities/classes/classes.types";
import type { Locale } from "@/i18n/routing";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { formatDateTime } from "@/shared/lib/format";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { UserPlus } from "@/ui/icons/lucide";

/** The class's single-use codes, newest first: only a pending one can be copied or revoked. */
export function LiveClassInvites({ teachingClass }: { teachingClass: ClassView }) {
  const t = useTranslations("teaching.classes"),
    tRoot = useTranslations(),
    locale = useLocale() as Locale,
    toast = useAppToast();
  const invites = useClassInvites(teachingClass.id),
    create = useCreateInvite(),
    revoke = useRevokeInvite();
  const [copied, setCopied] = useState<string | null>(null);
  const items = invites.data?.pages.flatMap((page) => page.items) ?? [];
  const failure = create.error ?? revoke.error;
  const errorText = (error: unknown) =>
    getApiErrorMessage(error, tRoot, { codeMessages: CLASS_ERROR_MESSAGES });

  async function copy(invite: ClassInvite) {
    try {
      await navigator.clipboard.writeText(invite.code);
      setCopied(invite.id);
    } catch {
      toast({ body: t("live.copyFailed"), tone: TOAST_TONES.ERROR });
    }
  }

  return (
    <section
      className="space-y-3 rounded-card border border-border bg-surface p-4"
      aria-labelledby="class-invites"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="class-invites" className="font-semibold">
          {t("invitations")}
        </h2>
        <Badge variant="neutral" label={t("openInvites", { count: teachingClass.openInviteCount ?? 0 })} />
      </div>
      <p className="text-xs text-fg-muted">{t("inviteNote")}</p>
      {teachingClass.archived ? null : (
        <Button
          variant="secondary"
          size="sm"
          icon={<Icon icon={UserPlus} size="sm" />}
          label={t("invite")}
          isLoading={create.isPending}
          onClick={() =>
            create.mutate(
              { id: teachingClass.id, key: crypto.randomUUID() },
              { onSuccess: () => toast({ body: t("live.inviteCreated") }) },
            )
          }
        />
      )}
      {failure ? (
        <p role="alert" className="text-sm text-danger">
          {errorText(failure)}
        </p>
      ) : null}
      {invites.isPending ? (
        <Skeleton height={72} />
      ) : invites.isError ? (
        <div role="alert" className="flex flex-col items-start gap-2">
          <p className="text-sm text-danger">{errorText(invites.error)}</p>
          <Button
            variant="secondary"
            size="sm"
            label={t("live.retry")}
            onClick={() => void invites.refetch()}
          />
        </div>
      ) : items.length ? (
        <ul className="space-y-2">
          {items.map((invite) => {
            const isPending = invite.status === INVITE_STATUS.PENDING;
            return (
              <li key={invite.id} className="space-y-2 rounded-control bg-surface-sunken p-3">
                <span className="flex items-center justify-between gap-2">
                  <code className="font-mono text-sm font-semibold break-all">{invite.code}</code>
                  <Badge
                    variant={isPending ? "success" : "neutral"}
                    label={t(`invitationStates.${INVITE_STATUS_KEYS[invite.status]}`)}
                  />
                </span>
                <span className="block text-xs text-fg-muted">
                  {invite.status === INVITE_STATUS.ACCEPTED && invite.acceptedAt
                    ? t("live.acceptedBy", {
                        name: invite.acceptedByName || t("live.someone"),
                        date: formatDateTime(invite.acceptedAt, locale),
                      })
                    : invite.status === INVITE_STATUS.REVOKED && invite.revokedAt
                      ? t("live.revokedOn", { date: formatDateTime(invite.revokedAt, locale) })
                      : t("expires", { date: formatDateTime(invite.expiresAt, locale) })}
                </span>
                {isPending && !teachingClass.archived ? (
                  <span className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      label={t(copied === invite.id ? "copied" : "copyCode")}
                      onClick={() => void copy(invite)}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      label={t("revoke")}
                      isLoading={revoke.isPending && revoke.variables?.inviteId === invite.id}
                      onClick={() =>
                        revoke.mutate(
                          { id: teachingClass.id, inviteId: invite.id },
                          { onSuccess: () => toast({ body: t("live.inviteRevoked") }) },
                        )
                      }
                    />
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-xs text-fg-subtle">{t("noInvitations")}</p>
      )}
      {invites.hasNextPage ? (
        <Button
          variant="ghost"
          size="sm"
          label={t("live.loadMore")}
          isLoading={invites.isFetchingNextPage}
          onClick={() => void invites.fetchNextPage()}
        />
      ) : null}
    </section>
  );
}
