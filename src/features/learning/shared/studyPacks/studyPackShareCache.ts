import { PACK_STORAGE } from "@/entities/learning/studyPacks/studyPack.constants";
import {
  decodePackEnvelope,
  decodeGuestClaim,
  type PackEnvelope,
} from "@/entities/learning/studyPacks/studyPack.transport";
import type { GuestClaim } from "@/entities/learning/studyPacks/studyPack.types";
import { record } from "@/entities/learning/contentImport/contentImport.json";
let revision = 1;
const listeners = new Set<() => void>();
function changed() {
  revision += 1;
  listeners.forEach((notify) => notify());
}
export const subscribePackCache = (notify: () => void) => {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
};
export const packCacheRevision = () => revision;
export const packCacheServerRevision = () => 0;
function records(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(PACK_STORAGE.SHARES) ?? "{}");
    return record(value)
      ? Object.fromEntries(
          Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
        )
      : {};
  } catch {
    return {};
  }
}
export function readCachedShare(token: string) {
  const json = records()[token];
  return json ? decodePackEnvelope(json) : null;
}
export function cachedShareSources() {
  return Object.values(records()).flatMap((json) => {
    const e = decodePackEnvelope(json);
    return e && !e.revoked ? e.recall : [];
  });
}
/** Browser-session transport cache contains published projections only, never private drafts or progress. */
export function writeCachedShares(envelopes: PackEnvelope[], revoked: string[]) {
  const current = records();
  for (const token of revoked) {
    const old = current[token] && decodePackEnvelope(current[token]);
    if (old)
      current[token] = JSON.stringify({
        ...old,
        revoked: true,
        questions: "",
        questionRefs: [],
        workbooks: [],
        resources: [],
        recall: [],
      });
  }
  for (const envelope of envelopes) current[envelope.token] = JSON.stringify(envelope);
  sessionStorage.setItem(PACK_STORAGE.SHARES, JSON.stringify(current));
  changed();
}
export function saveGuestClaim(claim: GuestClaim) {
  sessionStorage.setItem(PACK_STORAGE.CLAIM, JSON.stringify(claim));
}
export function readGuestClaim() {
  try {
    const json = sessionStorage.getItem(PACK_STORAGE.CLAIM);
    return json ? decodeGuestClaim(json) : null;
  } catch {
    return null;
  }
}
export function clearGuestClaim() {
  sessionStorage.removeItem(PACK_STORAGE.CLAIM);
}
