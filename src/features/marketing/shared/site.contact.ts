import { OPERATOR } from "@/shared/constants/operator.constants";

/** Optional, read at runtime on the server, so the address can change without a rebuild. */
const CONTACT_EMAIL_ENV = "TRELLIS_CONTACT_EMAIL";
const CONTACT_URL_ENV = "TRELLIS_CONTACT_URL";
const WEB_ADDRESS = /^https?:\/\//i;

export type SiteContact = { email?: string; url?: string };

/** How to reach whoever runs the site, or undefined when the deployment names no way to. */
export function siteContact(): SiteContact | undefined {
  // Bracket access keeps Next from inlining the value at build time. The address printed on the
  // legal pages stands in, so one deployment does not have to state it twice.
  const email = process.env[CONTACT_EMAIL_ENV]?.trim() || OPERATOR.contact || undefined;
  const raw = process.env[CONTACT_URL_ENV]?.trim();
  const url = raw && WEB_ADDRESS.test(raw) ? raw : undefined;
  return email || url ? { email, url } : undefined;
}
