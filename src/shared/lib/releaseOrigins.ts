/**
 * A release build without these origins looks fine and is broken: the policy blocks the live
 * connection and every stored picture, with nothing on screen. Read by next.config.ts.
 */
const ORIGIN_SCHEMES = {
  TRELLIS_LIVE_ORIGINS: ["wss:", "ws:"],
  TRELLIS_MEDIA_ORIGINS: ["https:", "http:"],
} as const;

/** A source with a path only matches that path, so anything but a bare origin is refused. */
function isBareOrigin(value: string, schemes: readonly string[]): boolean {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return schemes.includes(url.protocol) && url.origin === value.replace(/\/$/, "");
}

export function releaseOriginProblems(environment: Readonly<Record<string, string | undefined>>): string[] {
  return Object.entries(ORIGIN_SCHEMES).flatMap(([name, schemes]) => {
    const values = (environment[name] ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    if (values.length === 0) return [`${name} is not set`];
    return values
      .filter((value) => !isBareOrigin(value, schemes))
      .map((value) => `${name}: "${value}" is not an origin such as ${schemes[0]}//host.example.test`);
  });
}
