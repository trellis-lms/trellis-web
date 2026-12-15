import { SESSION_CRYPTO } from "./session.constants";
import type { SessionPayload } from "./session.types";

/**
 * Seals the session into one opaque string with AES-256-GCM (confidentiality plus tamper
 * detection) through WebCrypto, so it runs the same on Node and on Cloudflare Workers.
 * Pure: the keys are passed in, and the env var is read in `shared/api/backend.ts`.
 */

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** Binds the ciphertext to this format, so a value sealed for another purpose never opens here. */
const ADDITIONAL_DATA = encoder.encode(`trellis-session-${SESSION_CRYPTO.VERSION}`);

export class SessionKeyError extends Error {}

function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function importKey(secret: string): Promise<CryptoKey> {
  let raw: Uint8Array<ArrayBuffer>;
  try {
    raw = fromBase64(secret.trim());
  } catch {
    throw new SessionKeyError("The session secret is not base64.");
  }
  if (raw.length !== SESSION_CRYPTO.KEY_BYTES) {
    throw new SessionKeyError(`The session secret must decode to ${SESSION_CRYPTO.KEY_BYTES} bytes.`);
  }
  return crypto.subtle.importKey("raw", raw, SESSION_CRYPTO.ALGORITHM, false, ["encrypt", "decrypt"]);
}

export async function sealSession(payload: SessionPayload, secret: string): Promise<string> {
  const key = await importKey(secret);
  // A fresh random IV per seal: GCM breaks completely if a key and IV pair repeats.
  const iv = crypto.getRandomValues(new Uint8Array(SESSION_CRYPTO.IV_BYTES));
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: SESSION_CRYPTO.ALGORITHM, iv, additionalData: ADDITIONAL_DATA },
      key,
      encoder.encode(JSON.stringify(payload)),
    ),
  );
  const sealed = new Uint8Array(iv.length + cipher.length);
  sealed.set(iv);
  sealed.set(cipher, iv.length);
  return `${SESSION_CRYPTO.VERSION}${SESSION_CRYPTO.VERSION_SEPARATOR}${toBase64Url(sealed)}`;
}

function isPayload(value: unknown): value is SessionPayload {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.accessToken === "string" &&
    typeof candidate.refreshToken === "string" &&
    typeof candidate.accessExpiresAt === "number"
  );
}

async function openWith(sealed: Uint8Array<ArrayBuffer>, secret: string): Promise<SessionPayload | null> {
  try {
    const key = await importKey(secret);
    const iv = sealed.slice(0, SESSION_CRYPTO.IV_BYTES);
    const cipher = sealed.slice(SESSION_CRYPTO.IV_BYTES);
    const plain = await crypto.subtle.decrypt(
      { name: SESSION_CRYPTO.ALGORITHM, iv, additionalData: ADDITIONAL_DATA },
      key,
      cipher,
    );
    const parsed: unknown = JSON.parse(decoder.decode(plain));
    return isPayload(parsed) ? parsed : null;
  } catch {
    // Wrong key, tampering and a malformed value are all "no session"; none is worth telling apart.
    return null;
  }
}

/** Tries each secret in order (current first, then the previous one kept for rotation). */
export async function unsealSession(
  value: string,
  secrets: readonly string[],
): Promise<SessionPayload | null> {
  const prefix = `${SESSION_CRYPTO.VERSION}${SESSION_CRYPTO.VERSION_SEPARATOR}`;
  if (!value.startsWith(prefix)) return null;
  let sealed: Uint8Array<ArrayBuffer>;
  try {
    sealed = fromBase64(value.slice(prefix.length));
  } catch {
    return null;
  }
  if (sealed.length <= SESSION_CRYPTO.IV_BYTES) return null;
  for (const secret of secrets) {
    const payload = await openWith(sealed, secret);
    if (payload) return payload;
  }
  return null;
}
