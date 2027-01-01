/**
 * What a release build must be given. Without the origins it looks fine and is broken: the policy
 * blocks the live connection and every stored picture, with nothing on screen. Without the operator
 * the privacy and terms pages name nobody to write to. Read by next.config.ts.
 */
const ORIGIN_SCHEMES = {
  TRELLIS_LIVE_ORIGINS: ["wss:", "ws:"],
  TRELLIS_MEDIA_ORIGINS: ["https:", "http:"],
  // Canonical addresses and link pictures must be absolute, and the public pages are built ahead.
  TRELLIS_PUBLIC_ORIGIN: ["https:", "http:"],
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

const OPERATOR_NAME = "NEXT_PUBLIC_OPERATOR_NAME";
const CONTACT_EMAIL = "NEXT_PUBLIC_CONTACT_EMAIL";
// Loose on purpose: it catches a URL, a name or two addresses, not every invalid mailbox.
const EMAIL_SHAPE = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;

export function releaseOperatorProblems(environment: Readonly<Record<string, string | undefined>>): string[] {
  const contact = environment[CONTACT_EMAIL]?.trim();
  return [
    ...(environment[OPERATOR_NAME]?.trim() ? [] : [`${OPERATOR_NAME} is not set`]),
    ...(!contact
      ? [`${CONTACT_EMAIL} is not set`]
      : EMAIL_SHAPE.test(contact)
        ? []
        : [`${CONTACT_EMAIL}: not an email address`]),
  ];
}
