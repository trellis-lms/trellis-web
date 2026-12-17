"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Menu } from "@/ui/icons/lucide";
import { LocaleSwitcher } from "@/app/[locale]/_components/LocaleSwitcher";
import { ThemeToggle } from "@/app/[locale]/_components/ThemeToggle";
import type { AreaDef, AreaId } from "@/shared/navigation/appAreas.types";
import type { NavContext } from "@/shared/navigation/appAreas.utils";
import { AppAccountMenu } from "./AppAccountMenu";
import { AreaSwitch } from "./AreaSwitch";
import { MOBILE_NAV_ID } from "./shell.constants";

/** A row inside the content panel, not a bar of its own, so the page starts at the same left edge. */
export function AppTopBar({
  area,
  areas,
  context,
  isMenuOpen,
  onToggleMenu,
}: {
  area: AreaId;
  areas: readonly AreaDef[];
  context: NavContext;
  isMenuOpen: boolean;
  onToggleMenu: () => void;
}) {
  const t = useTranslations("shell");
  return (
    <div className="flex items-center justify-end gap-2 px-4 py-4 md:px-6">
      <AreaSwitch area={area} areas={areas} context={context} />
      <LocaleSwitcher isCompact />
      <ThemeToggle />
      <AppAccountMenu area={area} areas={areas} context={context} />
      <div className="shrink-0 xl:hidden">
        <Button
          variant="ghost"
          size="sm"
          isIconOnly
          icon={<Icon icon={Menu} size="sm" />}
          label={t("menu")}
          aria-expanded={isMenuOpen}
          aria-controls={MOBILE_NAV_ID}
          onClick={onToggleMenu}
        />
      </div>
    </div>
  );
}
