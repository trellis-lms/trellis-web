"use client";

import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useAreaSwitches } from "@/entities/appConfig/appConfig.queries";
import { usePathname } from "@/i18n/navigation";
import { switchesOfPath } from "@/shared/navigation/appAreas.utils";

// Only a switched-off area shows it, so no other page carries its code.
const AreaClosed = dynamic(() => import("./AreaClosed").then((module) => module.AreaClosed));

/**
 * The one route-level check of the server switches, mounted by every frame a screen can sit in. A
 * closed screen is never mounted, so it sends nothing to the refused endpoints. A screen that is
 * already open stays mounted when its switch goes off: it may hold work that is not saved yet, and
 * the server's refusals say what happened.
 */
export function AreaSwitchGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const t = useTranslations("shell.closed");
  const { closed, isAnswered } = useAreaSwitches();
  const switches = switchesOfPath(pathname);
  const off = switches.find((area) => closed.has(area));
  const isOpenable = !off && (switches.length === 0 || isAnswered);
  const [opened, setOpened] = useState({ pathname, isOpen: isOpenable });
  if (opened.pathname !== pathname || (!opened.isOpen && isOpenable))
    setOpened({ pathname, isOpen: isOpenable });

  if (isOpenable || (opened.pathname === pathname && opened.isOpen)) return children;
  if (off) return <AreaClosed area={off} />;
  return (
    <div role="status" aria-label={t("loading")} className="flex w-full min-w-0 flex-col gap-4 p-6">
      <Skeleton height={64} />
      <Skeleton height={240} />
    </div>
  );
}
