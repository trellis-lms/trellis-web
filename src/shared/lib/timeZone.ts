import { APP_TIME_ZONE } from "@/shared/constants/time";

/*
 * The one place that knows which time zone the viewer is in. Converting a typed date and time is
 * `wallClock.ts`; writing one out is `format.ts`.
 */

/** For calendar dates, which name a day and not an instant, so no zone may move them. */
export const UTC_TIME_ZONE = "UTC";

function isTimeZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/** The browser's own zone, or nothing where `Intl` cannot tell. Use before storing it anywhere. */
export function detectTimeZone(): string | undefined {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return zone && isTimeZone(zone) ? zone : undefined;
  } catch {
    return undefined;
  }
}

/** The browser's own zone; the app zone where `Intl` cannot tell. */
export function browserTimeZone(): string {
  return detectTimeZone() ?? APP_TIME_ZONE;
}

/**
 * The zone the current render shows times in. The root sets it (`useViewerTimeZoneRoot`) before its
 * children render: the app zone on the server and during hydration, so the markup matches, then
 * the viewer's. Formatters read it as their default, so no caller passes a zone.
 */
let renderZone: string = APP_TIME_ZONE;

export function viewerTimeZone(): string {
  return renderZone;
}

export function setRenderTimeZone(zone: string) {
  renderZone = zone;
}
