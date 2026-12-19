import type { ElementType, ReactNode } from "react";
import { cn } from "../lib/cn";

/**
 * How wide the column is. A named choice, never a `max-w-*` class: `Container` already sets
 * `lg:max-w-*`, and tailwind-merge does not merge across breakpoints, so a plain `max-w-full` in
 * `className` loses to it. `local/no-container-width-classname` rejects that.
 */
export const CONTAINER_WIDTHS = { DEFAULT: "default", FULL: "full", NARROW: "narrow" } as const;
export type ContainerWidth = (typeof CONTAINER_WIDTHS)[keyof typeof CONTAINER_WIDTHS];

const WIDTH_CLASSES: Record<ContainerWidth, string> = {
  default: "lg:max-w-10/12",
  full: "lg:max-w-none",
  narrow: "lg:max-w-5xl",
};

/**
 * The one content column the site uses. Header, page sections and the footer all read from here,
 * so their left edges line up instead of drifting apart per screen.
 */
export function Container({
  as: Tag = "div",
  width = CONTAINER_WIDTHS.DEFAULT,
  className,
  children,
}: {
  as?: ElementType;
  width?: ContainerWidth;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tag className={cn("mx-auto w-full px-4 sm:px-6 lg:px-8", WIDTH_CLASSES[width], className)}>
      {children}
    </Tag>
  );
}
