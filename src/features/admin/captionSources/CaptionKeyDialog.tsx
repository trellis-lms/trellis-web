"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextInput } from "@astryxdesign/core/TextInput";
import { CAPTION_PROVIDER_NAMES } from "@/entities/adminCaptionSources/captionSources.fixtures";
import type { CaptionKeyError, CaptionProviderId } from "@/entities/adminCaptionSources/captionSources.types";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { useAdminCaptionSources } from "../shared/providers/AdminCaptionSourcesProvider";

const DIALOG_WIDTH = "30rem";
const FIELD_STATUS = { ERROR: "error" } as const;

/** One masked field, empty every time: a saved key cannot be read back, only replaced. */
export function CaptionKeyDialog({
  provider,
  onClose,
}: {
  provider: CaptionProviderId;
  onClose: () => void;
}) {
  const t = useTranslations("adminCaptions.keys");
  const showToast = useAppToast();
  const { model, saveKey } = useAdminCaptionSources();
  const [value, setValue] = useState("");
  const [error, setError] = useState<CaptionKeyError | null>(null);
  const name = CAPTION_PROVIDER_NAMES[provider];
  const isReplacing = model.keys.some((key) => key.provider === provider && key.saved);

  function submit(event: FormEvent) {
    event.preventDefault();
    // Copying from a provider's page often brings a trailing space or line break along.
    const result = saveKey({ provider, key: value.trim() });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    showToast({ body: t("saved", { name }) });
    onClose();
  }

  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      purpose="form"
      width={DIALOG_WIDTH}
    >
      <DialogHeader
        title={isReplacing ? t("replaceTitle", { name }) : t("enterTitle", { name })}
        onOpenChange={onClose}
      />
      <form onSubmit={submit} className="flex flex-col gap-4 px-4 py-5">
        <TextInput
          type="password"
          label={t("field", { name })}
          description={t(`fieldHints.${provider}`)}
          value={value}
          onChange={(next) => {
            setValue(next);
            setError(null);
          }}
          status={error ? { type: FIELD_STATUS.ERROR, message: t(`errors.${error}`) } : undefined}
          // Browsers ignore "off" on password fields and offer the admin's own sign-in password.
          autoComplete="new-password"
          hasAutoFocus
          hasSpellCheck={false}
          width="100%"
        />
        <p className="text-sm text-fg-muted">{isReplacing ? t("replaceNote") : t("enterNote")}</p>
        <p className="rounded-control bg-info-subtle p-3 text-sm text-fg-brand">{t("sampleNote")}</p>
        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <Button label={t("cancel")} onClick={onClose} />
          <Button type="submit" variant="primary" label={t("save")} isDisabled={!value.trim()} />
        </div>
      </form>
    </Dialog>
  );
}
