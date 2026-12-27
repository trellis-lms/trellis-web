"use client";

import { useTranslations } from "next-intl";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan } from "@/entities/auth/auth.queries";
import { RequirePermission } from "@/features/auth/guards/RequirePermission";
import { ExamDevicePanel } from "@/features/examDevices/shared/ExamDevicePanel";
import { ADMIN_ROUTES } from "@/shared/constants/routes/admin.routes";

export function AdminExamDevicesPage() {
  return (
    <RequirePermission permission={PERMISSIONS.EXAM_DEVICE_READ}>
      <ExamDevices />
    </RequirePermission>
  );
}

function ExamDevices() {
  const t = useTranslations("examRounds.devices");
  const { can } = useCan();
  return (
    <ExamDevicePanel
      title={t("title")}
      description={t("description")}
      // Signing someone out stays on the account screen, with its reason and its protections.
      sessionsHref={can(PERMISSIONS.USER_READ) ? ADMIN_ROUTES.userSessions : undefined}
    />
  );
}
