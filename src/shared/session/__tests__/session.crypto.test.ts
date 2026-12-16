import { describe, expect, it } from "vitest";
import { sealSession, SessionKeyError, unsealSession } from "../session.crypto";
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
