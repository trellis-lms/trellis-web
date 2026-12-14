"use client";
import { useLocale, useTranslations } from "next-intl";
import { MobileNav as MobileNavPanel } from "@astryxdesign/core/MobileNav";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import vietnamese from "@astryxdesign/core/locales/vi-VN.generated.js";
import chinese from "@astryxdesign/core/locales/zh-CN.generated.js";
import { Icon } from "@astryxdesign/core/Icon";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/ui/lib/cn";
import type { NavGroup } from "./LearningShell";
import type { ShellRole } from "@/entities/learning/learning.constants";
import { LearningAreaLinks } from "./LearningModeLinks";
const COMPONENT_MESSAGES = { vi: vietnamese, zh: chinese };
const MOBILE_NAV_ITEM_CLASSES =
  "flex shrink-0 items-center gap-3 rounded-control px-3 py-2.5 text-sm whitespace-nowrap";
export function LearningMobileNav({
  groups,
  role,
  id,
  isOpen,
  onOpenChange,
  onNavigate,
}: {
  groups: readonly NavGroup[];
  role: ShellRole;
  id: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigate: () => void;
}) {
  const t = useTranslations("learning.shell");
  const tNav = useTranslations("learning.nav");
  const pathname = usePathname();
  const locale = useLocale();
  return (
    <InternationalizationProvider locale={locale} messages={COMPONENT_MESSAGES}>
      <MobileNavPanel
        id={id}
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        label={t("navLabel")}
        header={t("navLabel")}
        side="end"
      >
        <LearningAreaLinks role={role} mobile />
        <nav aria-label={t("navLabel")}>
          {groups.map((group, index) => (
            <section key={group.titleKey ?? index} className="mb-4">
              {group.titleKey ? (
                <h2 className="mb-2 border-t border-border px-3 pt-4 text-xs text-fg-subtle">
                  {t(group.titleKey)}
                </h2>
              ) : null}
              <ul className="grid gap-1">
                {group.items.map((item) => (
                  <li key={item.key}>
                    {item.isDisabled ? (
                      <span
                        role="link"
                        aria-disabled="true"
                        title={tNav("previewSoon")}
                        className={cn(MOBILE_NAV_ITEM_CLASSES, "text-fg-subtle")}
                      >
                        <Icon icon={item.icon} size="sm" />
                        {tNav(item.key)}
                      </span>
                    ) : (
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={
                          pathname === item.href ||
                          (item.matchDescendants && pathname.startsWith(`${item.href}/`))
                            ? "page"
                            : undefined
                        }
                        className={cn(
                          MOBILE_NAV_ITEM_CLASSES,
                          "w-full text-fg-muted hover:bg-surface-hover hover:text-fg",
                          (pathname === item.href ||
                            (item.matchDescendants && pathname.startsWith(`${item.href}/`))) &&
                            "bg-info-subtle font-medium text-fg-brand",
                        )}
                      >
                        <Icon icon={item.icon} size="sm" />
                        {tNav(item.key)}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>
      </MobileNavPanel>
    </InternationalizationProvider>
  );
}
