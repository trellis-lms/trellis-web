"use client";
import { useMemo, useState } from "react";
import qrcode from "qrcode-generator";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Switch } from "@astryxdesign/core/Switch";
import { TextInput } from "@astryxdesign/core/TextInput";
import { formatInviteCode } from "@/entities/instructor/groups/inviteCode.utils";
import { EXAM_LINK_ROUTES } from "@/shared/constants/routes/examLink.routes";
const QR_AUTO_VERSION = 0,
  QR_CORRECTION = "M",
  QR_QUIET_ZONE = 4;

export type ShareLink = { code: string; enabled: boolean };

/**
 * The round's public link: anyone who has it takes the exam, signed in or as a guest. Where the
 * link is kept is the caller's business; `link` is null while the round never had one.
 */
export function ShareLinkDialog({
  link,
  isBusy = false,
  lockedOnNote,
  failure,
  onSwitch,
  onReplace,
  onClose,
}: {
  link: ShareLink | null;
  isBusy?: boolean;
  /** Why the link cannot be switched off now; set only while it is on and must stay on. */
  lockedOnNote?: string | undefined;
  failure?: string;
  onSwitch: (enabled: boolean) => void;
  onReplace: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("instructor.sessions");
  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogHeader
        title={t("share")}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      />
      <section className="min-w-0 space-y-4 p-5">
        <p className="text-sm text-fg-muted">{t("shareNote")}</p>
        <Switch
          label={t("shareSwitch")}
          description={lockedOnNote ?? (link?.enabled ? t("shareOn") : t("shareOff"))}
          value={Boolean(link?.enabled)}
          isDisabled={isBusy || Boolean(lockedOnNote && link?.enabled)}
          onChange={onSwitch}
        />
        {link?.enabled ? (
          <OpenLink key={link.code} code={link.code} isBusy={isBusy} onReplace={onReplace} />
        ) : null}
        {failure ? (
          <p role="alert" className="text-sm text-danger">
            {failure}
          </p>
        ) : null}
      </section>
    </Dialog>
  );
}

/** The address, its code and QR; a new code mounts it again, so no old "copied" note stays. */
function OpenLink({ code, isBusy, onReplace }: { code: string; isBusy: boolean; onReplace: () => void }) {
  const t = useTranslations("instructor.sessions"),
    locale = useLocale();
  const [copied, setCopied] = useState<boolean | null>(null),
    [confirmReplace, setConfirmReplace] = useState(false);
  const link = `${window.location.origin}/${locale}${EXAM_LINK_ROUTES.exam(code)}`;
  return (
    <>
      <TextInput label={t("shareLink")} value={link} isReadOnly />
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          label={t("copy")}
          onClick={() => {
            void navigator.clipboard.writeText(link).then(
              () => setCopied(true),
              () => setCopied(false),
            );
          }}
        />
        {confirmReplace ? (
          <>
            <Button
              variant="destructive"
              label={t("shareReplaceConfirm")}
              isLoading={isBusy}
              onClick={onReplace}
            />
            <Button
              variant="ghost"
              label={t("shareReplaceCancel")}
              onClick={() => setConfirmReplace(false)}
            />
          </>
        ) : (
          <Button variant="secondary" label={t("shareReplace")} onClick={() => setConfirmReplace(true)} />
        )}
      </div>
      {confirmReplace ? <p className="text-sm text-fg-muted">{t("shareReplaceNote")}</p> : null}
      {copied !== null ? (
        <p role="status" className="text-sm">
          {t(copied ? "copied" : "copyFailed")}
        </p>
      ) : null}
      <div className="flex min-w-0 flex-col items-center gap-4 border-t border-border pt-4 sm:flex-row sm:items-start">
        <LinkQr link={link} />
        <div className="min-w-0 space-y-2">
          <p className="text-sm font-semibold">{t("shareCode", { code: formatInviteCode(code) })}</p>
          <p className="text-xs text-fg-muted">{t("shareGuestAttempts")}</p>
        </div>
      </div>
    </>
  );
}

function LinkQr({ link }: { link: string }) {
  const t = useTranslations("instructor.sessions");
  const qr = useMemo(() => {
    const code = qrcode(QR_AUTO_VERSION, QR_CORRECTION);
    code.addData(link);
    code.make();
    return code;
  }, [link]);
  const modules = qr.getModuleCount(),
    size = modules + QR_QUIET_ZONE * 2;
  const path = Array.from({ length: modules }, (_, row) =>
    Array.from({ length: modules }, (_, col) =>
      qr.isDark(row, col) ? `M${col + QR_QUIET_ZONE},${row + QR_QUIET_ZONE}h1v1h-1z` : "",
    ).join(""),
  ).join("");
  return (
    <svg
      role="img"
      aria-label={t("qr")}
      viewBox={`0 0 ${size} ${size}`}
      className="size-40 shrink-0 rounded-control p-2 scheme-light"
      shapeRendering="crispEdges"
    >
      <title>{t("qr")}</title>
      {/* QR contrast is an optical encoding requirement independent of the application theme. */}
      <rect width={size} height={size} fill="Canvas" />
      <path d={path} fill="CanvasText" />
    </svg>
  );
}
