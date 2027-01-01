"use client";

import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
import { useAreaSwitches } from "@/entities/appConfig/appConfig.queries";
import { usePathname } from "@/i18n/navigation";
import { switchesOfPath } from "@/shared/navigation/appAreas.utils";
import { PageLoading } from "@/shared/loading/PageLoading";

// Only a switched-off area shows it, so no other page carries its code.
const AreaClosed = dynamic(() => import("./AreaClosed").then((module) => module.AreaClosed), {
  loading: () => <PageLoading className="p-6" />,
});

/**
 * The one route-level check of the server switches, mounted by every frame a screen can sit in. A
 * closed screen is never mounted, so it sends nothing to the refused endpoints. A screen that is
 * already open stays mounted when its switch goes off: it may hold work that is not saved yet, and
 * the server's refusals say what happened.
 */
export function AreaSwitchGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { closed, isAnswered } = useAreaSwitches();
  const switches = switchesOfPath(pathname);
  const off = switches.find((area) => closed.has(area));
  const isOpenable = !off && (switches.length === 0 || isAnswered);
  const [opened, setOpened] = useState({ pathname, isOpen: isOpenable });
  if (opened.pathname !== pathname || (!opened.isOpen && isOpenable))
    setOpened({ pathname, isOpen: isOpenable });

  if (isOpenable || (opened.pathname === pathname && opened.isOpen)) return children;
  if (off) return <AreaClosed area={off} />;
  return <PageLoading className="p-6" />;
}
