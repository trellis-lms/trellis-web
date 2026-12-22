"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { ACCOUNT_ADMIN_CAPABILITIES, ACCOUNT_ADMIN_GROUPS } from "@/entities/auth/account.fixtures";
import { PERMISSION_AREA_ORDER, PERMISSION_CATALOG } from "@/entities/auth/account.constants";
import type { Permission } from "@/entities/auth/auth.constants";
import type { AuthUser } from "@/entities/auth/auth.types";
import { formatNumber } from "@/shared/lib/format";
import {
  BookOpen,
  ChevronDown,
  CircleCheck,
  History,
  LayoutDashboard,
  Layers,
  ListChecks,
  LockKeyhole,
  Settings,
  Sparkles,
  Users,
  Bell,
} from "@/ui/icons/lucide";
import { IconTile } from "@/ui/primitives/IconTile";
import { SettingsSectionHeader } from "@/ui/layout/SettingsSectionHeader";

const FEATURE_ICONS = {
  workspace: LayoutDashboard,
  users: Users,
  access: LockKeyhole,
  content: BookOpen,
  privacy: History,
  operations: Settings,
  ai: Sparkles,
  runs: ListChecks,
  questions: ListChecks,
  sources: Layers,
  platform: Settings,
  announcements: Bell,
};

export function AccountAccess({ user, fullAdmin }: { user: AuthUser; fullAdmin: boolean }) {
  const t = useTranslations("account");
  const tCapabilities = useTranslations("adminAccess.capabilities");
  const locale = useLocale();
  const [opened, setOpened] = useState<ReadonlySet<string>>(
    () => new Set(ACCOUNT_ADMIN_GROUPS.slice(0, 2).map((item) => item.key)),
  );
  const allOpen = ACCOUNT_ADMIN_GROUPS.every((item) => opened.has(item.key));
  const catalog = Object.entries(PERMISSION_CATALOG) as [
    Permission,
    (typeof PERMISSION_CATALOG)[Permission],
  ][];
  const granted = catalog.filter(([permission]) => user.permissions.includes(permission));
  const count = fullAdmin
    ? ACCOUNT_ADMIN_GROUPS.filter((item) =>
        item.capabilities.every((capability) => ACCOUNT_ADMIN_CAPABILITIES.includes(capability)),
      ).length
    : granted.length;
  const areaGroups = PERMISSION_AREA_ORDER.map((area) => ({
    area,
    items: catalog.filter(([, entry]) => entry.area === area),
  })).filter((group) => group.items.length > 0);

  return (
    <section aria-labelledby="account-access-title" className="flex min-w-0 flex-col">
      <SettingsSectionHeader
        title={t("access.title")}
        description={t(fullAdmin ? "access.adminDescription" : "access.description")}
        aside={
          <Badge
            variant="info"
            label={t(fullAdmin ? "access.groupCount" : "access.count", {
              count: formatNumber(count, locale),
              total: formatNumber(fullAdmin ? ACCOUNT_ADMIN_GROUPS.length : catalog.length, locale),
            })}
          />
        }
      />
      <div>
        {fullAdmin ? (
          <>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-medium text-fg-muted">{t("access.allGroups")}</h3>
              <Button
                variant="ghost"
                size="sm"
                label={t(allOpen ? "access.collapse" : "access.expand")}
                onClick={() =>
                  setOpened(new Set(allOpen ? [] : ACCOUNT_ADMIN_GROUPS.map((item) => item.key)))
                }
              />
            </div>
            <div className="grid items-start gap-3 lg:grid-cols-2">
              {ACCOUNT_ADMIN_GROUPS.map((feature) => (
                <details
                  key={feature.key}
                  open={opened.has(feature.key)}
                  className="group min-w-0 overflow-hidden rounded-control border border-border open:border-brand/40"
                  onToggle={(event) => {
                    const isOpen = event.currentTarget.open;
                    setOpened((current) => {
                      if (current.has(feature.key) === isOpen) {
                        return current;
                      }
                      const next = new Set(current);
                      if (isOpen) {
                        next.add(feature.key);
                      } else {
                        next.delete(feature.key);
                      }
                      return next;
                    });
                  }}
                >
                  <summary className="flex cursor-pointer list-none items-center gap-3 px-3 py-3 group-open:bg-canvas hover:bg-surface-hover">
                    <IconTile icon={FEATURE_ICONS[feature.key]} className="size-8" />
                    <h4 className="min-w-0 flex-1 text-sm font-medium">{t(`groups.${feature.key}`)}</h4>
                    <span className="shrink-0 text-xs text-fg-muted">
                      {t("access.actions", { count: formatNumber(feature.capabilities.length, locale) })}
                    </span>
                    <Icon
                      icon={ChevronDown}
                      size="xsm"
                      className="shrink-0 text-fg-muted transition-transform duration-fast group-open:rotate-180"
                    />
                  </summary>
                  <ul className="divide-y divide-border border-t border-border px-3">
                    {feature.capabilities.map((capability) => (
                      <li key={capability} className="py-2">
                        <CheckboxInput
                          size="sm"
                          label={tCapabilities(capability)}
                          value={ACCOUNT_ADMIN_CAPABILITIES.includes(capability)}
                          isReadOnly
                        />
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-6">
            {areaGroups.map(({ area, items }) => {
              const held = items.filter(([permission]) => user.permissions.includes(permission));
              if (!held.length) return null;
              return (
                <section key={area} aria-label={t(`access.areaGroups.${area}`)}>
                  <div className="flex items-baseline justify-between gap-3 border-b border-border pb-2">
                    <Text type="label" weight="semibold">
                      {t(`access.areaGroups.${area}`)}
                    </Text>
                    <Text type="supporting" color="secondary">
                      {t("access.areaCount", {
                        count: formatNumber(held.length, locale),
                        total: formatNumber(items.length, locale),
                      })}
                    </Text>
                  </div>
                  <ul className="grid gap-x-8 xl:grid-cols-2">
                    {held.map(([permission, entry]) => (
                      <li key={permission} className="flex items-start gap-3 border-b border-border py-3">
                        <Icon icon={CircleCheck} size="sm" className="mt-0.5 shrink-0 text-success" />
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <Text type="body" weight="medium">
                            {t(`permissions.${entry.key}.label`)}
                          </Text>
                          <Text type="supporting" color="secondary">
                            {t(`permissions.${entry.key}.description`)}
                          </Text>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
            {!granted.length ? (
              <Text type="body" color="secondary">
                {t("noPermissions")}
              </Text>
            ) : null}
          </div>
        )}
      </div>
      <Text type="supporting" color="secondary" className="mt-6">
        {t("help.description")}
      </Text>
    </section>
  );
}
