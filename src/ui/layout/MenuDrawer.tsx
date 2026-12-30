"use client";

import { useRef, type ReactNode, type TouchEvent } from "react";
import { MobileNav } from "@astryxdesign/core/MobileNav";

/** How far a finger travels toward the edge before it means "close". */
const SWIPE_CLOSE_DISTANCE = 60;

/**
 * The phone menu: a drawer from the start edge, the side its button is on. Besides what the drawer
 * does itself (close button, Escape, a tap outside, focus back to the button), a swipe toward that
 * edge closes it.
 */
export function MenuDrawer({
  id,
  title,
  isOpen,
  onOpenChange,
  children,
}: {
  id: string;
  title: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  const start = useRef<{ x: number; y: number } | null>(null);

  const onTouchStart = ({ touches }: TouchEvent) => {
    const touch = touches[0];
    start.current = touch && touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
  };
  const onTouchEnd = ({ changedTouches }: TouchEvent) => {
    const touch = changedTouches[0];
    const from = start.current;
    start.current = null;
    if (!touch || !from) return;
    const across = from.x - touch.clientX;
    // Mostly sideways: a scroll down the menu drifts a little and must not close it.
    if (across > SWIPE_CLOSE_DISTANCE && across > Math.abs(touch.clientY - from.y) * 2) onOpenChange(false);
  };

  return (
    <MobileNav
      id={id}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      header={title}
      side="start"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {children}
    </MobileNav>
  );
}
