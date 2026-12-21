import { APP_TIME_ZONE } from "@/shared/constants/time";

/** The browser's own zone; the app zone where `Intl` cannot tell. */
export function browserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || APP_TIME_ZONE;
  } catch {
    return APP_TIME_ZONE;
  }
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
