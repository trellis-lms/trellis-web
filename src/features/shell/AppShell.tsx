"use client";

import { useState, type ReactNode } from "react";
import { ToastViewport } from "@astryxdesign/core/Toast";
import dynamic from "next/dynamic";
import { usePathname } from "@/i18n/navigation";
import {
  areaById,
  canEnterArea,
  enterableAreas,
  isFocusPath,
  shellAreaOf,
  visibleGroups,
} from "@/shared/navigation/appAreas.utils";
import type { AreaId, NavActionId } from "@/shared/navigation/appAreas.types";
import { NAV_ACTIONS } from "@/shared/navigation/appAreas.constants";
import { useToastPosition } from "@/shared/hooks/useToastPosition";
import { useFeedbackDialog } from "@/features/feedback/shared/useFeedbackDialog";
import { SessionNoticeToast } from "@/features/auth/shared/SessionNoticeToast";
import { ContentPanel } from "@/ui/layout/ContentPanel";
import { cn } from "@/ui/lib/cn";
import { AppSidebar } from "./AppSidebar";
import { AreaSwitchGate } from "./AreaSwitchGate";
import { MOBILE_NAV_ID } from "./shell.constants";
import { AppTopBar } from "./AppTopBar";
import { useNavContext } from "./useNavContext";

const AppMobileNav = dynamic(() => import("./AppMobileNav").then((module) => module.AppMobileNav), {
  loading: () => null,
});

// Its seen-state check and everything it shows stay out of every signed-in route's first load.
const OnboardingGate = dynamic(
  () => import("@/features/onboarding/shared/OnboardingGate").then((module) => module.OnboardingGate),
  { ssr: false },
);

// Loaded only for someone who may not be here.
const RequirePermission = dynamic(
  () => import("@/features/auth/guards/RequirePermission").then((module) => module.RequirePermission),
  { loading: () => null },
);

/**
 * The frame of every signed-in area: a sidebar on the canvas, and one rounded surface (the
 * content panel) holding the top bar and the page. The area comes from the route group, so a user
 * moving between pages of an area never sees the frame change. An address of an area the account may
 * not use keeps the account's own frame (`shellAreaOf`). It also hosts the toast viewport
 * (the one place the toast position is set).
 */
export function AppShell({ area, children }: { area: AreaId; children: ReactNode }) {
  const toastPosition = useToastPosition();
  const pathname = usePathname();
  const context = useNavContext();
  const requested = areaById(area);
  const shown = shellAreaOf(requested, context);
  const groups = visibleGroups(shown, context);
  const areas = enterableAreas(context);
  const isFocus = isFocusPath(pathname);
  // `null` until the user toggles: a focus screen starts collapsed, with no effect syncing it.
  const [collapsedChoice, setCollapsedChoice] = useState<boolean | null>(null);
  const isCollapsed = collapsedChoice ?? isFocus;
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [hasOpenedMenu, setHasOpenedMenu] = useState(false);
  const feedback = useFeedbackDialog();
  // A `Record`, so an action added to the registry cannot be left without a handler.
  const navActions: Record<NavActionId, () => void> = { [NAV_ACTIONS.FEEDBACK]: feedback.open };
  const runNavAction = (action: NavActionId) => navActions[action]();

  return (
    <ToastViewport position={toastPosition}>
      <SessionNoticeToast />
      <OnboardingGate />
      <div
        className={cn(
          "flex flex-1 gap-3 bg-canvas p-3",
          isFocus && "lg:h-dvh lg:max-h-dvh lg:flex-none lg:overflow-hidden",
          // A focus screen may ask to stand still on a phone too; only its own box then scrolls.
          isFocus &&
            "has-data-fixed-screen:h-dvh has-data-fixed-screen:max-h-dvh has-data-fixed-screen:flex-none has-data-fixed-screen:overflow-hidden",
        )}
      >
        <AppSidebar
          area={shown.id}
          groups={groups}
          isCollapsed={isCollapsed}
          onToggle={() => setCollapsedChoice(!isCollapsed)}
          onAction={runNavAction}
        />
        <ContentPanel
          isFlush={isFocus}
          header={
            <AppTopBar
              area={shown.id}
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
          {requested.entry && !canEnterArea(requested, context.can) ? (
            <RequirePermission permission={requested.entry}>{children}</RequirePermission>
          ) : (
            <AreaSwitchGate>{children}</AreaSwitchGate>
          )}
        </ContentPanel>
        {hasOpenedMenu ? (
          <AppMobileNav
            id={MOBILE_NAV_ID}
            area={shown.id}
            groups={groups}
            isOpen={isMenuOpen}
            onOpenChange={setIsMenuOpen}
            onAction={runNavAction}
          />
        ) : null}
      </div>
      {feedback.dialog}
    </ToastViewport>
  );
}
