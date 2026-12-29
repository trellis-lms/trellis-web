"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { useLocale } from "next-intl";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import { ToastViewport } from "@astryxdesign/core/Toast";
import dynamic from "next/dynamic";
import { usePathname } from "@/i18n/navigation";
import {
  areaById,
  canEnterArea,
  enterableAreas,
  isFocusPath,
  visibleGroups,
} from "@/shared/navigation/appAreas.utils";
import type { AreaId } from "@/shared/navigation/appAreas.types";
import { useToastPosition } from "@/shared/hooks/useToastPosition";
import { SessionNoticeToast } from "@/features/auth/shared/SessionNoticeToast";
import { ContentPanel } from "@/ui/layout/ContentPanel";
import { cn } from "@/ui/lib/cn";
import { AppSidebar } from "./AppSidebar";
import { AreaSwitchGate } from "./AreaSwitchGate";
import { MOBILE_NAV_ID } from "./shell.constants";
import { AppTopBar } from "./AppTopBar";
import { useNavContext } from "./useNavContext";

const AppMobileNav = dynamic(() => import("./AppMobileNav").then((module) => module.AppMobileNav));

// Its seen-state check and everything it shows stay out of every signed-in route's first load.
const OnboardingGate = dynamic(
  () => import("@/features/onboarding/shared/OnboardingGate").then((module) => module.OnboardingGate),
  { ssr: false },
);

// Loaded only for someone who may not be here.
const RequirePermission = dynamic(() =>
  import("@/features/auth/guards/RequirePermission").then((module) => module.RequirePermission),
);

/**
 * The frame of every signed-in area: a sidebar on the canvas, and one rounded surface (the
 * content panel) holding the top bar and the page. The area comes from the route group, so a user
 * moving between pages of an area never sees the frame change. It also hosts the toast viewport
 * (the one place the toast position is set) and Astryx's component messages. The layout reads those on
 * the server, so only the reader's language is sent.
 */
export function AppShell({
  area,
  componentMessages,
  children,
}: {
  area: AreaId;
  componentMessages: ComponentProps<typeof InternationalizationProvider>["messages"];
  children: ReactNode;
}) {
  const toastPosition = useToastPosition();
  const locale = useLocale();
  const pathname = usePathname();
  const context = useNavContext();
  const current = areaById(area);
  const groups = visibleGroups(current, context);
  const areas = enterableAreas(context);
  const isFocus = isFocusPath(pathname);
  // `null` until the user toggles: a focus screen starts collapsed, with no effect syncing it.
  const [collapsedChoice, setCollapsedChoice] = useState<boolean | null>(null);
  const isCollapsed = collapsedChoice ?? isFocus;
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [hasOpenedMenu, setHasOpenedMenu] = useState(false);

  return (
    <InternationalizationProvider locale={locale} messages={componentMessages}>
      <ToastViewport position={toastPosition}>
        <SessionNoticeToast />
        <OnboardingGate />
        <div
          className={cn(
            "flex flex-1 gap-3 bg-canvas p-3",
            isFocus && "lg:h-dvh lg:max-h-dvh lg:flex-none lg:overflow-hidden",
          )}
        >
          <AppSidebar
            area={area}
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
            {/* An area with an entry permission refuses the rest here, so no page of it can forget to. */}
            {current.entry && !canEnterArea(current, context.can) ? (
              <RequirePermission permission={current.entry}>{children}</RequirePermission>
            ) : (
              <AreaSwitchGate>{children}</AreaSwitchGate>
            )}
          </ContentPanel>
          {hasOpenedMenu ? (
            <AppMobileNav
              id={MOBILE_NAV_ID}
              area={area}
              groups={groups}
              isOpen={isMenuOpen}
              onOpenChange={setIsMenuOpen}
            />
          ) : null}
        </div>
      </ToastViewport>
    </InternationalizationProvider>
  );
}
