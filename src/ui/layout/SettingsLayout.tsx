import type { ReactNode } from "react";
import { List, ListItem } from "@astryxdesign/core/List";
import { Icon } from "@astryxdesign/core/Icon";
import type { LucideIcon } from "lucide-react";

const NAV_DENSITY = "spacious";
const NAV_EDGE = "outset";

export type SettingsNavItem = {
  key: string;
  label: string;
  icon?: LucideIcon;
  /** A section on its own route. */
  href?: string;
  /** A section of the same page. */
  onSelect?: () => void;
  isSelected: boolean;
};

/**
 * Settings pages: a section list beside the panel of the selected section (the Astryx
 * `settings-sidebar` pattern). Below `md` the list sits above the panel instead of beside it.
 */
export function SettingsLayout({
  navLabel,
  items,
  children,
}: {
  navLabel: string;
  items: readonly SettingsNavItem[];
  children: ReactNode;
}) {
  return (
    <div className="grid min-w-0 gap-6 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-10">
      <nav aria-label={navLabel} className="min-w-0 md:border-r md:border-border md:pr-4">
        <List density={NAV_DENSITY} edge={NAV_EDGE}>
          {items.map((item) => (
            <ListItem
              key={item.key}
              label={item.label}
              startContent={item.icon ? <Icon icon={item.icon} size="sm" /> : undefined}
              href={item.href}
              onClick={item.onSelect}
              isSelected={item.isSelected}
            />
          ))}
        </List>
      </nav>
      <div className="max-w-3xl min-w-0">{children}</div>
    </div>
  );
}
