"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Table, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { TextInput } from "@astryxdesign/core/TextInput";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { CAPABILITIES, ROW_ID_KEY } from "@/entities/identityAdmin/identityAdmin.constants";
import { ADMIN_ROLES } from "@/entities/identityAdmin/identityAdmin.fixtures";
import type { Capability } from "@/entities/identityAdmin/identityAdmin.types";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";

type CapabilityRow = { id: Capability };

export function AdminPermissionsPage() {
  const t = useTranslations("adminAccess");
  const [search, setSearch] = useState("");
  const rows = Object.values(CAPABILITIES)
    .filter((value) =>
      `${t(`capabilities.${value}`)} ${t(`capabilityDescriptions.${value}`)}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
    )
    .map((id) => ({ id }));
  const columns: TableColumn<CapabilityRow>[] = [
    {
      key: "id",
      header: t("access.capability"),
      width: proportional(2),
      renderCell: (item) => t(`capabilities.${item.id}`),
    },
    {
      key: "description",
      header: t("fields.description"),
      width: proportional(3),
      renderCell: (item) => t(`capabilityDescriptions.${item.id}`),
    },
    {
      key: "roles",
      header: t("fields.roles"),
      width: proportional(2),
      renderCell: (item) =>
        ADMIN_ROLES.filter((role) => role.capabilities.includes(item.id))
          .map((role) => t(`roles.${role.id}.name`))
          .join(t("common.separator")),
    },
  ];
  return (
    <AdminPreviewScreen
      title={t("access.permissionsTitle")}
      description={t("access.permissionsDescription")}
      capability={CAPABILITIES.ACCESS_READ}
    >
      <div className="flex flex-col gap-5">
        <TextInput label={t("access.search")} value={search} onChange={setSearch} />
        {rows.length ? (
          <div className="rounded-control border border-border bg-surface">
            <Table data={rows} columns={columns} idKey={ROW_ID_KEY} />
          </div>
        ) : (
          <EmptyState title={t("states.empty")} description={t("users.clearHint")} />
        )}
      </div>
    </AdminPreviewScreen>
  );
}
