export const CLIENT_DEVICE_TYPES = { DESKTOP: "desktop", MOBILE: "mobile", TABLET: "tablet" } as const;
export type ClientDeviceType = (typeof CLIENT_DEVICE_TYPES)[keyof typeof CLIENT_DEVICE_TYPES];

/** Shown by the UI as "unknown"; the parser never guesses a name it cannot read. */
export const CLIENT_UNKNOWN = "unknown";

/** A short description of the browser and device, never the raw user-agent string. */
export type ClientLabel = { browser: string; os: string; deviceType: ClientDeviceType };

// Order matters: Edge and Opera also say "Chrome", and Chrome also says "Safari".
const BROWSER_RULES: readonly (readonly [RegExp, string])[] = [
  [/Edg(e|A|iOS)?\//, "Edge"],
  [/OPR\/|Opera/, "Opera"],
  [/Firefox\/|FxiOS\//, "Firefox"],
  [/Chrome\/|CriOS\//, "Chrome"],
  [/Safari\//, "Safari"],
];
// Order matters: iPhone user agents say "like Mac OS X", Android ones say "Linux".
const OS_RULES: readonly (readonly [RegExp, string])[] = [
  [/iPhone|iPad|iPod/, "iOS"],
  [/Android/, "Android"],
  [/Windows/, "Windows"],
  [/Mac OS X|Macintosh/, "macOS"],
  [/CrOS/, "ChromeOS"],
  [/Linux/, "Linux"],
];
const TABLET_PATTERN = /iPad|Tablet|Android(?!.*Mobile)/;
const MOBILE_PATTERN = /Mobi|iPhone|iPod|Android/;

function firstMatch(rules: readonly (readonly [RegExp, string])[], userAgent: string) {
  return rules.find(([pattern]) => pattern.test(userAgent))?.[1] ?? CLIENT_UNKNOWN;
}

export function parseClientLabel(userAgent: string): ClientLabel {
  return {
    browser: firstMatch(BROWSER_RULES, userAgent),
    os: firstMatch(OS_RULES, userAgent),
    deviceType: TABLET_PATTERN.test(userAgent)
      ? CLIENT_DEVICE_TYPES.TABLET
      : MOBILE_PATTERN.test(userAgent)
        ? CLIENT_DEVICE_TYPES.MOBILE
        : CLIENT_DEVICE_TYPES.DESKTOP,
  };
}

/** Browser-only. The real backend reads the same facts from the request, never from the client. */
export function currentClientLabel(): ClientLabel {
  return parseClientLabel(typeof navigator === "undefined" ? "" : navigator.userAgent);
}

export function sameClient(a: ClientLabel, b: ClientLabel) {
  return a.browser === b.browser && a.os === b.os && a.deviceType === b.deviceType;
}
