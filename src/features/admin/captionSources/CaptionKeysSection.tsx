"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge, type BadgeVariant } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import {
  CAPTION_KEY_STATES,
  CAPTION_PROVIDER_NAMES,
} from "@/entities/adminCaptionSources/captionSources.constants";
import { useSaveCaptionKey } from "@/entities/adminCaptionSources/captionSources.queries";
import { captionKeyErrorKey } from "@/entities/adminCaptionSources/captionSources.utils";
import { captionKeyState, sourcesOfProvider } from "@/entities/adminCaptionSources/captionSources.selectors";
import type {
  CaptionKeyState,
  CaptionProviderId,
  CaptionSourcesModel,
} from "@/entities/adminCaptionSources/captionSources.types";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan } from "@/entities/auth/auth.queries";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { formatDateTime, formatList } from "@/shared/lib/format";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { CaptionKeyDialog } from "./CaptionKeyDialog";
import { useCaptionSourceName } from "./useCaptionSourceName";

const STATE_VARIANTS: Record<CaptionKeyState, BadgeVariant> = {
  [CAPTION_KEY_STATES.SAVED]: "success",
  [CAPTION_KEY_STATES.MISSING]: "neutral",
  [CAPTION_KEY_STATES.REJECTED]: "error",
};

/** The provider accounts that pay for captions. A saved key is only ever replaced or removed. */
export function CaptionKeysSection({ model }: { model: CaptionSourcesModel }) {
  const t = useTranslations("adminCaptions.keys");
  const locale = useLocale();
  const showToast = useAppToast();
  const sourceName = useCaptionSourceName();
  const { can } = useCan();
  const saveKey = useSaveCaptionKey();
  const [editing, setEditing] = useState<CaptionProviderId | null>(null);
  const [removing, setRemoving] = useState<CaptionProviderId | null>(null);
  const writable = can(PERMISSIONS.CAPTION_KEY_MANAGE);

  /** Only sources that are on stop working when their key goes. */
  function stoppedBy(provider: CaptionProviderId): string[] {
    return sourcesOfProvider(model.settings, provider)
      .filter((setting) => setting.enabled)
      .map((setting) => sourceName(setting.id));
  }

  function remove(provider: CaptionProviderId) {
    setRemoving(null);
    saveKey.mutate(
      { provider, key: null },
      {
        onSuccess: () => showToast({ body: t("removed", { name: CAPTION_PROVIDER_NAMES[provider] }) }),
        onError: (cause) =>
          showToast({ body: t(`errors.${captionKeyErrorKey(cause)}`), tone: TOAST_TONES.ERROR }),
      },
    );
  }

  const stopped = removing ? stoppedBy(removing) : [];
  return (
    <section aria-labelledby="caption-keys" className="flex min-w-0 flex-col gap-4">
      <div>
        <h2 id="caption-keys" className="text-lg font-semibold">
          {t("title")}
        </h2>
        <p className="mt-1 text-sm text-fg-muted">{t("description")}</p>
      </div>
      <ul className="min-w-0 divide-y divide-border rounded-card border border-border bg-surface">
        {model.keys.map((key) => {
          const name = CAPTION_PROVIDER_NAMES[key.provider];
          const state = captionKeyState(key);
          const used = sourcesOfProvider(model.settings, key.provider);
          return (
            <li
              key={key.provider}
              className="flex min-w-0 flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold">{name}</h3>
                  <Badge variant={STATE_VARIANTS[state]} label={t(`states.${state}`)} />
                </div>
                <p className="mt-1 text-sm text-fg-muted">
                  {t("usedBy", {
                    sources: formatList(
                      used.map((setting) => sourceName(setting.id)),
                      locale,
                    ),
                  })}
                </p>
                {key.saved ? (
                  <p className="mt-2 text-sm">
                    {t("endsWith", { lastFour: key.saved.lastFour })}
                    <span className="block text-xs text-fg-muted">
                      {t("savedMeta", {
                        author: key.saved.by ?? t("unknownAuthor"),
                        time: formatDateTime(key.saved.at, locale),
                      })}
                    </span>
                  </p>
                ) : null}
                {state === CAPTION_KEY_STATES.REJECTED ? (
                  <p className="mt-2 text-sm text-danger">{t("rejectedHint", { name })}</p>
                ) : null}
              </div>
              {writable ? (
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant={state === CAPTION_KEY_STATES.SAVED ? "secondary" : "primary"}
                    label={key.saved ? t("replace") : t("enter")}
                    aria-label={key.saved ? t("replaceFor", { name }) : t("enterFor", { name })}
                    onClick={() => setEditing(key.provider)}
                  />
                  {key.saved ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      label={t("remove")}
                      aria-label={t("removeFor", { name })}
                      onClick={() => setRemoving(key.provider)}
                    />
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      {!writable ? <p className="text-sm text-fg-muted">{t("readOnly")}</p> : null}
      {editing ? (
        <CaptionKeyDialog
          key={editing}
          provider={editing}
          isReplacing={model.keys.some((key) => key.provider === editing && key.saved !== null)}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {removing ? (
        <AlertDialog
          isOpen
          onOpenChange={(open) => {
            if (!open) setRemoving(null);
          }}
          title={t("removeTitle", { name: CAPTION_PROVIDER_NAMES[removing] })}
          description={
            stopped.length
              ? t("removeStops", { sources: formatList(stopped, locale) })
              : t("removeStopsNothing")
          }
          cancelLabel={t("cancel")}
          actionLabel={t("remove")}
          onAction={() => remove(removing)}
        />
      ) : null}
    </section>
  );
}
