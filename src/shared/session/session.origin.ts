import { FETCH_SITE, SAFE_METHODS } from "./session.constants";

export type WriteOriginInput = {
  method: string;
  /** The `Origin` request header, or null when absent. */
  origin: string | null;
  /** The `Sec-Fetch-Site` request header, or null when absent. */
  fetchSite: string | null;
  /** `scheme://host` this app is served from, as the browser addressed it. */
  appOrigin: string;
};

/**
 * CSRF check for the BFF: an unsafe method must come from this app's own origin. `Origin` wins
 * when present (a mismatch is refused even if `Sec-Fetch-Site` says otherwise); without it,
 * `Sec-Fetch-Site: same-origin` is accepted. A request with neither (a script, an old client)
 * is refused: the browser always sends one of them on a cross-site write.
 */
export function isAllowedWrite({ method, origin, fetchSite, appOrigin }: WriteOriginInput): boolean {
  if (SAFE_METHODS.includes(method.toUpperCase())) return true;
  if (origin !== null) return origin === appOrigin;
  return fetchSite === FETCH_SITE.SAME_ORIGIN;
}
