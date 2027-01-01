"use client";

import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  ADMIN_USER_EMAIL_MAX_LENGTH,
  ADMIN_USER_ERROR_MESSAGES,
  ADMIN_USER_ERRORS,
  ADMIN_USER_FIELDS,
  ADMIN_USER_NAME_MAX_LENGTH,
} from "@/entities/identityAdmin/users/adminUsers.constants";
import { useAdminUser, useUpdateAdminUser } from "@/entities/identityAdmin/users/adminUsers.queries";
import type { AdminUserDetail, UpdateUserRequest } from "@/entities/identityAdmin/users/adminUsers.types";
import type { Locale } from "@/i18n/routing";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { fieldError } from "@/shared/lib/formStatus";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";

const DIALOG_WIDTH = "34rem";

type Props = { userId: string; onClose: () => void; onOpenRoles: () => void };

export function EditUserDialog({ userId, onClose, onOpenRoles }: Props) {
  const t = useTranslations("adminAccess.userDirectory");
  const tAll = useTranslations();
  const query = useAdminUser(userId);

  return (
    <Dialog isOpen onOpenChange={(open) => !open && onClose()} purpose="form" width={DIALOG_WIDTH}>
      <DialogHeader title={t("edit.title")} onOpenChange={(open) => !open && onClose()} />
      {query.data ? (
        <EditUserForm user={query.data} onClose={onClose} onOpenRoles={onOpenRoles} />
      ) : (
        <div className="px-4 py-5">
          {query.isError ? (
            <ErrorState
              title={t("detail.errorTitle")}
              description={getApiErrorMessage(query.error, tAll)}
              retryLabel={tAll("common.actions.retry")}
              onRetry={() => void query.refetch()}
            />
          ) : (
            <Skeleton className="h-40 w-full rounded-control" />
          )}
        </div>
      )}
    </Dialog>
  );
}

function EditUserForm({
  user,
  onClose,
  onOpenRoles,
}: {
  user: AdminUserDetail;
  onClose: () => void;
  onOpenRoles: () => void;
}) {
  const t = useTranslations("adminAccess.userDirectory");
  const tAll = useTranslations();
  const locale = useLocale() as Locale;
  const showToast = useAppToast();
  const [name, setName] = useState(user.displayName);
  const [email, setEmail] = useState(user.email ?? "");
  const [submitted, setSubmitted] = useState(false);
  const save = useUpdateAdminUser(user.id, locale);

  const changedName = name.trim() !== user.displayName ? name.trim() : undefined;
  const changedEmail =
    !user.emailManagedExternally && email.trim().toLowerCase() !== (user.email ?? "")
      ? email.trim()
      : undefined;
  const violated = (field: string) =>
    save.error instanceof ApiError && save.error.body?.errors?.some((item) => item.field === field);
  const emailTaken =
    ApiError.is(save.error, ADMIN_USER_ERRORS.EMAIL_TAKEN) ||
    ApiError.is(save.error, ADMIN_USER_ERRORS.EMAIL_MANAGED_EXTERNALLY);
  const nameError =
    (submitted && !name.trim()) || violated(ADMIN_USER_FIELDS.NAME)
      ? t("edit.nameInvalid", { max: ADMIN_USER_NAME_MAX_LENGTH })
      : undefined;
  const emailError = emailTaken
    ? getApiErrorMessage(save.error, tAll, { codeMessages: ADMIN_USER_ERROR_MESSAGES })
    : (submitted && changedEmail === "") || violated(ADMIN_USER_FIELDS.EMAIL)
      ? t("edit.emailInvalid")
      : undefined;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (!name.trim() || changedEmail === "" || save.isPending) return;
    const body: UpdateUserRequest = { displayName: changedName, email: changedEmail };
    save.mutate(body, {
      onSuccess: () => {
        showToast({
          body: changedEmail ? t("notice.emailRequested", { email: changedEmail }) : t("notice.edited"),
        });
        onClose();
      },
      onError: (error) => {
        const atField =
          ApiError.is(error, ADMIN_USER_ERRORS.EMAIL_TAKEN) ||
          ApiError.is(error, ADMIN_USER_ERRORS.EMAIL_MANAGED_EXTERNALLY) ||
          (error instanceof ApiError && Boolean(error.body?.errors?.length));
        if (atField) return;
        showToast({
          body: getApiErrorMessage(error, tAll, {
            codeMessages: ADMIN_USER_ERROR_MESSAGES,
            fallback: "adminAccess.userDirectory.errors.failed",
          }),
          tone: TOAST_TONES.ERROR,
        });
      },
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 px-4 py-5">
      <TextInput
        label={t("edit.name")}
        value={name}
        onChange={(next) => {
          setName(next);
          save.reset();
        }}
        isRequired
        isDisabled={save.isPending}
        status={fieldError(nameError)}
        statusVariant="detached"
      />
      <TextInput
        label={t("detail.email")}
        description={
          user.emailManagedExternally
            ? t("edit.emailManaged")
            : t("edit.emailHint", { max: ADMIN_USER_EMAIL_MAX_LENGTH })
        }
        type="email"
        value={email}
        onChange={(next) => {
          setEmail(next);
          save.reset();
        }}
        isDisabled={save.isPending || user.emailManagedExternally}
        status={fieldError(emailError)}
        statusVariant="detached"
      />
      <div className="flex flex-wrap items-center gap-2 text-sm text-fg-muted">
        <span>{t("edit.rolesHint")}</span>
        <Button variant="ghost" size="sm" label={t("edit.openRoles")} onClick={onOpenRoles} />
      </div>
      <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
        <Button label={t("actions.cancel")} onClick={onClose} isDisabled={save.isPending} />
        <Button
          type="submit"
          variant="primary"
          label={t("edit.save")}
          isLoading={save.isPending}
          isDisabled={changedName === undefined && changedEmail === undefined}
        />
      </div>
    </form>
  );
}
