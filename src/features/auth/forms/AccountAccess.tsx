"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Icon } from "@astryxdesign/core/Icon";
import { ACCOUNT_ADMIN_CAPABILITIES, ACCOUNT_ADMIN_GROUPS } from "@/entities/auth/account.fixtures";
import { PERMISSION_AREA_ORDER, PERMISSION_CATALOG } from "@/entities/auth/account.constants";
import type { Permission } from "@/entities/auth/auth.constants";
import type { AuthUser } from "@/entities/auth/auth.types";
import { formatNumber } from "@/shared/lib/format";
import {
  BookOpen,
  ChevronDown,
  History,
  LayoutDashboard,
  Layers,
  ListChecks,
  LockKeyhole,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  Bell,
} from "@/ui/icons/lucide";
import { IconTile } from "@/ui/primitives/IconTile";

const FEATURE_ICONS = {
  workspace: LayoutDashboard,
  users: Users,
  access: LockKeyhole,
  courses: BookOpen,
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
    <section
      aria-labelledby="account-access-title"
      className="overflow-hidden rounded-card border border-border bg-surface"
    >
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border bg-info-subtle p-5 md:p-6">
        <div className="flex min-w-0 items-start gap-3">
          <IconTile icon={ShieldCheck} className="bg-surface text-fg-brand" />
          <div className="min-w-0">
            <h2 id="account-access-title" className="text-lg font-semibold">
              {t("access.title")}
            </h2>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-fg-muted">
              {t(fullAdmin ? "access.adminDescription" : "access.description")}
            </p>
          </div>
        </div>
        <p className="rounded-control bg-surface px-3 py-2 text-xs font-medium text-fg-brand">
          {t(fullAdmin ? "access.groupCount" : "access.count", {
            count: formatNumber(count, locale),
            total: formatNumber(fullAdmin ? ACCOUNT_ADMIN_GROUPS.length : catalog.length, locale),
          })}
        </p>
      </header>
      <div className="p-4 md:p-5">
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
          <div className="flex flex-col gap-5">
            {areaGroups.map(({ area, items }) => {
              const held = items.filter(([permission]) => user.permissions.includes(permission)).length;
              return (
                <section key={area} aria-label={t(`access.areaGroups.${area}`)}>
                  <h3 className="mb-1 flex items-baseline justify-between gap-3 text-sm font-medium">
                    {t(`access.areaGroups.${area}`)}
                    <span className="text-xs font-normal text-fg-muted">
                      {t("access.areaCount", {
                        count: formatNumber(held, locale),
                        total: formatNumber(items.length, locale),
                      })}
                    </span>
                  </h3>
                  <ul className="divide-y divide-border">
                    {items.map(([permission, entry]) => (
                      <li key={permission} className="py-3">
                        <CheckboxInput
                          size="sm"
                          label={t(`permissions.${entry.key}.label`)}
                          description={t(`permissions.${entry.key}.description`)}
                          value={user.permissions.includes(permission)}
                          isReadOnly
                        />
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
            {!user.permissions.length ? <p className="text-sm text-fg-muted">{t("noPermissions")}</p> : null}
            {user.permissions.length ? (
              <details className="border-t border-border pt-4">
                <summary className="cursor-pointer text-sm font-medium">{t("access.details")}</summary>
                <p className="mt-2 text-sm text-fg-muted">{t("access.detailsDescription")}</p>
                <ul className="mt-3 text-xs text-fg-muted">
                  {user.permissions.map((item) => (
                    <li key={item} className="py-1 font-mono break-all">
                      {item}
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </div>
        )}
      </div>
      <p className="border-t border-border bg-surface-sunken px-5 py-4 text-xs leading-relaxed text-fg-muted md:px-6">
        {t("help.description")}
      </p>
    </section>
  );
}
