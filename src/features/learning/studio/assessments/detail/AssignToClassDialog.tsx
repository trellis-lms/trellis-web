"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Selector } from "@astryxdesign/core/Selector";
import type { TeachingCohort } from "@/entities/instructor/groups/teachingGroups.types";
import { useRouter } from "@/i18n/navigation";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";

/** Picks the class an exam goes to, then opens the assign form with that class already chosen. */
export function AssignToClassDialog({
  examId,
  title,
  classes,
  onClose,
}: {
  examId: string;
  title: string;
  classes: readonly TeachingCohort[];
  onClose: () => void;
}) {
  const t = useTranslations("instructor.exams.detail"),
    router = useRouter();
  const [classId, setClassId] = useState(classes.length === 1 ? (classes[0]?.id ?? "") : "");
  const close = (open: boolean) => {
    if (!open) onClose();
  };
  return (
    <Dialog isOpen onOpenChange={close} purpose="form">
      <DialogHeader title={t("assignTitle")} onOpenChange={close} />
      <form
        className="flex min-w-0 flex-col gap-5 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (classId) router.push(STUDIO_ROUTES.studioNewSessionFor(examId, classId));
        }}
      >
        <p className="text-sm text-fg-muted">{t("assignNote", { title })}</p>
        <Selector
          label={t("assignClass")}
          placeholder={t("assignPick")}
          value={classId}
          onChange={setClassId}
          options={classes.map((item) => ({
            value: item.id,
            label: item.name,
            description: t("students", { count: item.members.length }),
          }))}
        />
        <span className="flex justify-end gap-2">
          <Button variant="secondary" label={t("cancel")} onClick={onClose} />
          <Button type="submit" variant="primary" label={t("assignContinue")} isDisabled={!classId} />
        </span>
      </form>
    </Dialog>
  );
}
