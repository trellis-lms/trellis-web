import { describe, expect, it } from "vitest";
import { SEAL_PURPOSES } from "../session.constants";
import {
  codeChallengeOf,
  isSameSecret,
  randomToken,
  sealExpiring,
  sealSession,
  SessionKeyError,
  unsealExpiring,
  unsealSession,
} from "../session.crypto";
import type { SessionPayload } from "../session.types";

const keyOf = (fill: number) => btoa(String.fromCharCode(...new Uint8Array(32).fill(fill)));
const CURRENT = keyOf(1);
const PREVIOUS = keyOf(2);
const OTHER = keyOf(3);

const payload: SessionPayload = {
  accessToken: "access-example",
  refreshToken: "refresh-example",
  accessExpiresAt: 1_800_000_000_000,
};

describe("session cookie crypto", () => {
  it("round-trips the payload and never shows a token in the sealed value", async () => {
    const sealed = await sealSession(payload, CURRENT);

    expect(sealed).not.toContain(payload.accessToken);
    expect(sealed).not.toContain(payload.refreshToken);
    expect(await unsealSession(sealed, [CURRENT])).toEqual(payload);
  });

  it("uses a fresh IV, so sealing twice gives different values", async () => {
    expect(await sealSession(payload, CURRENT)).not.toBe(await sealSession(payload, CURRENT));
  });

  it("rejects a tampered value", async () => {
    const sealed = await sealSession(payload, CURRENT);
    // The last base64url character carries unused padding bits, so changing it can leave the bytes
    // as they were; a character in the middle always changes the ciphertext.
    const middle = Math.floor(sealed.length / 2);
    const tampered =
      sealed.slice(0, middle) + (sealed[middle] === "A" ? "B" : "A") + sealed.slice(middle + 1);

    expect(await unsealSession(tampered, [CURRENT])).toBeNull();
  });

  it("rejects a value sealed with another key", async () => {
    const sealed = await sealSession(payload, OTHER);

    expect(await unsealSession(sealed, [CURRENT, PREVIOUS])).toBeNull();
  });

  it("opens a value sealed with the previous key during rotation", async () => {
    const sealed = await sealSession(payload, PREVIOUS);

    expect(await unsealSession(sealed, [CURRENT, PREVIOUS])).toEqual(payload);
  });

  it("rejects values that were never sealed by this module", async () => {
    expect(await unsealSession("", [CURRENT])).toBeNull();
    expect(await unsealSession("not-a-session", [CURRENT])).toBeNull();
    expect(await unsealSession("v1.AAAA", [CURRENT])).toBeNull();
  });

  it("refuses a key that is not 32 bytes", async () => {
    await expect(sealSession(payload, btoa("short"))).rejects.toBeInstanceOf(SessionKeyError);
  });
});

describe("purpose-bound sealing", () => {
  const NOW = 1_800_000_000_000;
  const value = { state: "state-example", expiresAt: NOW + 1000 };

  it("opens only for the purpose it was sealed for", async () => {
    const sealed = await sealExpiring(SEAL_PURPOSES.OAUTH_STATE, value, CURRENT);

    expect(await unsealExpiring(SEAL_PURPOSES.OAUTH_STATE, sealed, [CURRENT], NOW)).toEqual(value);
    expect(await unsealExpiring(SEAL_PURPOSES.OAUTH_LINK, sealed, [CURRENT], NOW)).toBeNull();
    expect(await unsealExpiring(SEAL_PURPOSES.OAUTH_COMPLETION, sealed, [CURRENT], NOW)).toBeNull();
  });

  it("never opens a session as a sign-in value, or a sign-in value as a session", async () => {
    const session = await sealSession(payload, CURRENT);
    const lookalike = await sealExpiring(SEAL_PURPOSES.OAUTH_LINK, { ...payload, ...value }, CURRENT);

    expect(await unsealExpiring(SEAL_PURPOSES.OAUTH_STATE, session, [CURRENT], NOW)).toBeNull();
    expect(await unsealSession(lookalike, [CURRENT])).toBeNull();
  });

  it("refuses a value past its own expiry", async () => {
    const sealed = await sealExpiring(SEAL_PURPOSES.OAUTH_STATE, value, CURRENT);

    expect(await unsealExpiring(SEAL_PURPOSES.OAUTH_STATE, sealed, [CURRENT], value.expiresAt)).toBeNull();
  });

  it("makes a code challenge as RFC 7636 defines it, from unrepeated random values", async () => {
    // The worked example of RFC 7636 appendix B.
    expect(await codeChallengeOf("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe(
      "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
    );
    expect(randomToken()).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(randomToken()).not.toBe(randomToken());
    expect(isSameSecret("abc", "abc")).toBe(true);
    expect(isSameSecret("abc", "abd")).toBe(false);
    expect(isSameSecret("abc", "ab")).toBe(false);
  });
});
