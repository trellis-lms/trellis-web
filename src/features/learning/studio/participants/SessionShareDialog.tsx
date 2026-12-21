"use client";
import { useMemo, useState } from "react";
import qrcode from "qrcode-generator";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Switch } from "@astryxdesign/core/Switch";
import { TextInput } from "@astryxdesign/core/TextInput";
import { SESSION_ACTIONS as A } from "@/entities/instructor/sessions/assessmentSession.constants";
import type { SessionCommand } from "@/entities/instructor/sessions/assessmentSession.types";
import { formatInviteCode } from "@/entities/instructor/groups/inviteCode.utils";
import { EXAM_LINK_ROUTES } from "@/shared/constants/routes/examLink.routes";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
const QR_AUTO_VERSION = 0,
  QR_CORRECTION = "M",
  QR_QUIET_ZONE = 4;
type LinkCommandKind = typeof A.LINK_ON | typeof A.LINK_OFF | typeof A.LINK_REPLACE;

/** The round's public link: anyone who has it takes the exam, signed in or as a guest. */
export function SessionShareDialog({ sessionId, onClose }: { sessionId: string; onClose: () => void }) {
  const t = useTranslations("instructor.sessions"),
    locale = useLocale(),
    preview = useInstructorPreview();
  const [copied, setCopied] = useState<boolean | null>(null),
    [confirmReplace, setConfirmReplace] = useState(false),
    [failed, setFailed] = useState(false);
  const session = preview.model.assessmentSessions.find((s) => s.id === sessionId);
  const link = session
    ? `${window.location.origin}/${locale}${EXAM_LINK_ROUTES.exam(session.link.code)}`
    : "";
  const qr = useMemo(() => {
    const code = qrcode(QR_AUTO_VERSION, QR_CORRECTION);
    code.addData(link);
    code.make();
    return code;
  }, [link]);
  if (!session) return null;
  const enabled = session.link.enabled;
  const modules = qr.getModuleCount(),
    size = modules + QR_QUIET_ZONE * 2;
  const path = Array.from({ length: modules }, (_, row) =>
    Array.from({ length: modules }, (_, col) =>
      qr.isDark(row, col) ? `M${col + QR_QUIET_ZONE},${row + QR_QUIET_ZONE}h1v1h-1z` : "",
    ).join(""),
  ).join("");
  async function run(kind: LinkCommandKind) {
    if (!session) return;
    const command: SessionCommand = {
      kind,
      sessionId: session.id,
      expectedRevision: session.revision,
      reason: "",
      confirmed: true,
    };
    setFailed(false);
    setCopied(null);
    const result = await preview.applySession(command, preview.generation);
    setFailed(!result.ok);
    setConfirmReplace(false);
  }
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
          description={enabled ? t("shareOn") : t("shareOff")}
          value={enabled}
          onChange={(on) => void run(on ? A.LINK_ON : A.LINK_OFF)}
        />
        {enabled ? (
          <>
            <TextInput label={t("shareLink")} value={link} isReadOnly />
            <p className="text-xs text-fg-muted">
              {t("shareCode", { code: formatInviteCode(session.link.code) })}
            </p>
            <svg
              role="img"
              aria-label={t("qr")}
              viewBox={`0 0 ${size} ${size}`}
              className="mx-auto size-48 rounded-control p-2 scheme-light"
              shapeRendering="crispEdges"
            >
              <title>{t("qr")}</title>
              {/* QR contrast is an optical encoding requirement independent of the application theme. */}
              <rect width={size} height={size} fill="Canvas" />
              <path d={path} fill="CanvasText" />
            </svg>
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
                    onClick={() => void run(A.LINK_REPLACE)}
                  />
                  <Button
                    variant="ghost"
                    label={t("shareReplaceCancel")}
                    onClick={() => setConfirmReplace(false)}
                  />
                </>
              ) : (
                <Button
                  variant="secondary"
                  label={t("shareReplace")}
                  onClick={() => setConfirmReplace(true)}
                />
              )}
            </div>
            {confirmReplace ? <p className="text-sm text-fg-muted">{t("shareReplaceNote")}</p> : null}
          </>
        ) : null}
        {copied !== null ? (
          <p role="status" className="text-sm">
            {t(copied ? "copied" : "copyFailed")}
          </p>
        ) : null}
        {failed ? (
          <p role="alert" className="text-sm text-danger">
            {t("shareFailed")}
          </p>
        ) : null}
      </section>
    </Dialog>
  );
}
