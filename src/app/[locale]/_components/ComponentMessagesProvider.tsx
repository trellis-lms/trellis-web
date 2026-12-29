"use client";

import type { ComponentProps } from "react";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";

/**
 * A client module of our own: a server layout that renders the design system's provider directly
 * would ship every export of its entry point, the whole English catalog included.
 */
export function ComponentMessagesProvider(props: ComponentProps<typeof InternationalizationProvider>) {
  return <InternationalizationProvider {...props} />;
}
