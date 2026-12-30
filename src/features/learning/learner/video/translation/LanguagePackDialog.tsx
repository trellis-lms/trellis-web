"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Icon } from "@astryxdesign/core/Icon";
import { Download } from "@/ui/icons/lucide";

const DIALOG_WIDTH = 440;

/** Asks for the click Chrome needs before it downloads a language pack. */
export function LanguagePackDialog({ onDownload, onClose }: { onDownload: () => void; onClose: () => void }) {
  const t = useTranslations("videoStudy.translation");
  const changeOpen = (open: boolean) => {
    if (!open) onClose();
  };
  return (
    <Dialog isOpen onOpenChange={changeOpen} purpose="form" width={DIALOG_WIDTH}>
      <DialogHeader title={t("dialog.title")} onOpenChange={changeOpen} />
      <div className="flex flex-col gap-4 px-4 py-5">
        <p className="text-sm text-fg">{t("dialog.body")}</p>
        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <Button label={t("dialog.notNow")} onClick={onClose} />
          <Button
            variant="primary"
            icon={<Icon icon={Download} size="sm" />}
            label={t("download")}
            onClick={onDownload}
          />
        </div>
      </div>
    </Dialog>
  );
}
