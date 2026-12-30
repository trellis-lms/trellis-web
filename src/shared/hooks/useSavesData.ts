"use client";

import { useSyncExternalStore } from "react";

/** The Network Information API, which only some browsers have. */
type NavigatorWithConnection = Navigator & { connection?: { saveData?: boolean } };

const noSubscription = () => () => undefined;
const read = () => Boolean((navigator as NavigatorWithConnection).connection?.saveData);

/** True when the visitor asked the browser to use less data. */
export function useSavesData(): boolean {
  return useSyncExternalStore(noSubscription, read, () => false);
}
