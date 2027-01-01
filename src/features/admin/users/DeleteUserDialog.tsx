"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ADMIN_USER_ERROR_MESSAGES } from "@/entities/identityAdmin/users/adminUsers.constants";
import { useDeleteAdminUser } from "@/entities/identityAdmin/users/adminUsers.queries";
import type { AdminUserSummary } from "@/entities/identityAdmin/users/adminUsers.types";
import { useMutationFeedback } from "@/shared/hooks/useMutationFeedback";

const DIALOG_WIDTH = "34rem";
const REMOVED = ["access", "study", "feedback"] as const;
const ANONYMISED = ["identity", "scores", "teaching", "records"] as const;

type Props = { user: AdminUserSummary; onClose: () => void; onDeleted: () => void };

/** Says what goes and what stays before an action nothing can undo. */
export function DeleteUserDialog({ user, onClose, onDeleted }: Props) {
  const t = useTranslations("adminAccess.userDirectory");
  const [typed, setTyped] = useState("");
  const action = useDeleteAdminUser(user.id);
  // An account of an identity provider has no address of its own, so its name is typed instead.
  const expected = user.email ?? user.displayName;
  const matches = typed.trim().toLowerCase() === expected.toLowerCase();
  const feedback = useMutationFeedback<{ outcome: "DELETED" | "ANONYMISED" }>({
    success: ({ outcome }) => t(`notice.${outcome}`),
    error: { codeMessages: ADMIN_USER_ERROR_MESSAGES, fallback: "adminAccess.userDirectory.errors.failed" },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!matches || action.isPending) return;
    action.mutate(undefined, {
      onSuccess: (data) => {
        feedback.onSuccess(data);
        onDeleted();
      },
      onError: feedback.onError,
    });
  }

  function changeOpen(open: boolean) {
    // A request in flight cannot be taken back, so the dialog stays until it answers.
    if (!open && !action.isPending) onClose();
  }

  return (
    <Dialog isOpen onOpenChange={changeOpen} purpose="form" width={DIALOG_WIDTH}>
      <DialogHeader
        title={t("delete.title")}
        subtitle={
          user.email
            ? t("dialog.target", { name: user.displayName, email: user.email })
            : t("dialog.targetNoEmail", { name: user.displayName })
        }
        onOpenChange={changeOpen}
      />
      <form onSubmit={submit} noValidate autoComplete="off" className="flex flex-col gap-4 px-4 py-5">
        <p className="rounded-control bg-danger-subtle p-3 text-sm font-semibold text-fg">
          {t("delete.irreversible")}
        </p>
        <section className="text-sm">
          <h3 className="font-semibold">{t("delete.removedTitle")}</h3>
          <ul className="mt-1 list-disc pl-5 text-fg-muted">
            {REMOVED.map((key) => (
              <li key={key}>{t(`delete.removed.${key}`)}</li>
            ))}
          </ul>
        </section>
        <section className="text-sm">
          <h3 className="font-semibold">{t("delete.anonymisedTitle")}</h3>
          <ul className="mt-1 list-disc pl-5 text-fg-muted">
            {ANONYMISED.map((key) => (
              <li key={key}>{t(`delete.anonymised.${key}`)}</li>
            ))}
          </ul>
        </section>
        <p className="text-sm text-fg-muted">{t("delete.unused")}</p>
        <TextInput
          label={t(user.email ? "delete.confirmEmail" : "delete.confirmName")}
          description={expected}
          value={typed}
          onChange={setTyped}
          isRequired
          isDisabled={action.isPending}
        />
        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <Button label={t("actions.cancel")} onClick={onClose} isDisabled={action.isPending} />
          <Button
            type="submit"
            variant="destructive"
            label={t("actions.delete")}
            isDisabled={!matches}
            isLoading={action.isPending}
          />
        </div>
      </form>
    </Dialog>
  );
}
