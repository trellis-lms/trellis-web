"use client";
import { useMemo, useState } from "react";
import qrcode from "qrcode-generator";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextInput } from "@astryxdesign/core/TextInput";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
const QR_AUTO_VERSION = 0,
  QR_CORRECTION = "M",
  QR_QUIET_ZONE = 4;
export function SessionShareDialog({ sessionId, onClose }: { sessionId: string; onClose: () => void }) {
  const t = useTranslations("instructor.sessions"),
    locale = useLocale();
  const [copied, setCopied] = useState<boolean | null>(null);
  const link = `${window.location.origin}/${locale}${STUDIO_ROUTES.studioSession(sessionId)}`;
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
        <TextInput label={t("share")} value={link} isReadOnly />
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
        <Button
          variant="secondary"
          label={t("copy")}
          onClick={() => {
            void navigator.clipboard.writeText(link).then(
              () => setCopied(true),
              () => setCopied(false),
            );
          }}
        />
        {copied !== null ? (
          <p role="status" className="text-sm">
            {t(copied ? "copied" : "copyFailed")}
          </p>
        ) : null}
      </section>
    </Dialog>
  );
}
