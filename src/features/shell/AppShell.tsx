"use client";

import { useState, type ReactNode } from "react";
import { useLocale } from "next-intl";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import vietnamese from "@astryxdesign/core/locales/vi-VN.generated.js";
import chinese from "@astryxdesign/core/locales/zh-CN.generated.js";
import { ToastViewport } from "@astryxdesign/core/Toast";
import dynamic from "next/dynamic";
import { usePathname } from "@/i18n/navigation";
import { areaById, enterableAreas, isFocusPath, visibleGroups } from "@/shared/navigation/appAreas.utils";
import type { AreaId } from "@/shared/navigation/appAreas.types";
import { TOAST_INSET_BELOW_TOP_BAR_PX, TOAST_POSITION } from "@/shared/constants/toast";
import { useIsNarrowScreen } from "@/shared/hooks/useIsNarrowScreen";
import { ContentPanel } from "@/ui/layout/ContentPanel";
import { cn } from "@/ui/lib/cn";
import { AppSidebar } from "./AppSidebar";
import { MOBILE_NAV_ID } from "./shell.constants";
import { AppTopBar } from "./AppTopBar";
import { useNavContext } from "./useNavContext";

const AppMobileNav = dynamic(() => import("./AppMobileNav").then((module) => module.AppMobileNav));

const COMPONENT_MESSAGES = { vi: vietnamese, zh: chinese };

/**
 * The frame of every signed-in area: a sidebar on the canvas, and one rounded surface (the
 * content panel) holding the top bar and the page. The area comes from the route group, so a user
 * moving between pages of an area never sees the frame change. It also hosts the toast viewport
 * (the one place the toast position is set) and Astryx's component messages.
 */
export function AppShell({ area, children }: { area: AreaId; children: ReactNode }) {
  const locale = useLocale();
  const isNarrow = useIsNarrowScreen();
  const pathname = usePathname();
  const context = useNavContext();
  const groups = visibleGroups(areaById(area), context);
  const areas = enterableAreas(context);
  const isFocus = isFocusPath(pathname);
  // `null` until the user toggles: a focus screen starts collapsed, with no effect syncing it.
  const [collapsedChoice, setCollapsedChoice] = useState<boolean | null>(null);
  const isCollapsed = collapsedChoice ?? isFocus;
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [hasOpenedMenu, setHasOpenedMenu] = useState(false);

  return (
    <InternationalizationProvider locale={locale} messages={COMPONENT_MESSAGES}>
      <ToastViewport
        position={TOAST_POSITION}
        inset={isNarrow ? { top: TOAST_INSET_BELOW_TOP_BAR_PX } : undefined}
      >
        <div
          className={cn(
            "flex flex-1 gap-3 bg-canvas p-3",
            isFocus && "lg:h-dvh lg:max-h-dvh lg:flex-none lg:overflow-hidden",
          )}
        >
          <AppSidebar
            groups={groups}
            isCollapsed={isCollapsed}
            onToggle={() => setCollapsedChoice(!isCollapsed)}
          />
          <ContentPanel
            isFlush={isFocus}
            header={
              <AppTopBar
                area={area}
                areas={areas}
                groups={groups}
                context={context}
                isMenuOpen={isMenuOpen}
                onToggleMenu={() => {
                  setHasOpenedMenu(true);
                  setIsMenuOpen((open) => !open);
                }}
              />
            }
          >
            {children}
          </ContentPanel>
          {hasOpenedMenu ? (
            <AppMobileNav
              id={MOBILE_NAV_ID}
              groups={groups}
              areas={areas}
              context={context}
              area={area}
              isOpen={isMenuOpen}
              onOpenChange={setIsMenuOpen}
            />
          ) : null}
        </div>
      </ToastViewport>
    </InternationalizationProvider>
  );
}
