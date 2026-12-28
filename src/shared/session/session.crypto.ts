import { SEAL_PURPOSES, SESSION_CRYPTO, type SealPurpose } from "./session.constants";
import type { SessionPayload } from "./session.types";

/**
 * Seals the session and the short-lived sign-in values into one opaque string with AES-256-GCM (confidentiality plus tamper
 * detection) through WebCrypto, so it runs the same on Node and on Cloudflare Workers.
 * Pure: the keys are passed in, and the env var is read in `shared/api/backend.ts`.
 */

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** Binds the ciphertext to this format and purpose. */
const additionalData = (purpose: SealPurpose) =>
  encoder.encode(`trellis-${purpose}-${SESSION_CRYPTO.VERSION}`);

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

/** Seals any JSON value for one purpose; only an `unseal` for the same purpose opens it. */
async function seal(purpose: SealPurpose, value: unknown, secret: string): Promise<string> {
  const key = await importKey(secret);
  // A fresh random IV per seal: GCM breaks completely if a key and IV pair repeats.
  const iv = crypto.getRandomValues(new Uint8Array(SESSION_CRYPTO.IV_BYTES));
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: SESSION_CRYPTO.ALGORITHM, iv, additionalData: additionalData(purpose) },
      key,
      encoder.encode(JSON.stringify(value)),
    ),
  );
  const sealed = new Uint8Array(iv.length + cipher.length);
  sealed.set(iv);
  sealed.set(cipher, iv.length);
  return `${SESSION_CRYPTO.VERSION}${SESSION_CRYPTO.VERSION_SEPARATOR}${toBase64Url(sealed)}`;
}

async function openWith(
  purpose: SealPurpose,
  sealed: Uint8Array<ArrayBuffer>,
  secret: string,
): Promise<unknown> {
  try {
    const key = await importKey(secret);
    const iv = sealed.slice(0, SESSION_CRYPTO.IV_BYTES);
    const cipher = sealed.slice(SESSION_CRYPTO.IV_BYTES);
    const plain = await crypto.subtle.decrypt(
      { name: SESSION_CRYPTO.ALGORITHM, iv, additionalData: additionalData(purpose) },
      key,
      cipher,
    );
    return JSON.parse(decoder.decode(plain)) as unknown;
  } catch {
    // Wrong key, wrong purpose, tampering and a malformed value are all "nothing there"; none is
    // worth telling apart.
    return null;
  }
}

/** Tries each secret in order (current first, then the previous one kept for rotation). */
async function unseal(purpose: SealPurpose, value: string, secrets: readonly string[]): Promise<unknown> {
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
    const opened = await openWith(purpose, sealed, secret);
    if (opened !== null) return opened;
  }
  return null;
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

export function sealSession(payload: SessionPayload, secret: string): Promise<string> {
  return seal(SEAL_PURPOSES.SESSION, payload, secret);
}

export async function unsealSession(
  value: string,
  secrets: readonly string[],
): Promise<SessionPayload | null> {
  const opened = await unseal(SEAL_PURPOSES.SESSION, value, secrets);
  return isPayload(opened) ? opened : null;
}

/** A short-lived value: the expiry travels inside the seal, so a kept cookie lapses all the same. */
export type Expiring<T> = T & { expiresAt: number };
export type ExpiringPurpose = Exclude<SealPurpose, typeof SEAL_PURPOSES.SESSION>;

export function sealExpiring<T extends object>(
  purpose: ExpiringPurpose,
  payload: Expiring<T>,
  secret: string,
): Promise<string> {
  return seal(purpose, payload, secret);
}

/** Null once past `expiresAt`. The seal proves this module wrote the shape, so it is not re-checked. */
export async function unsealExpiring<T extends object>(
  purpose: ExpiringPurpose,
  value: string,
  secrets: readonly string[],
  now: number = Date.now(),
): Promise<Expiring<T> | null> {
  const opened = (await unseal(purpose, value, secrets)) as Expiring<T> | null;
  return typeof opened?.expiresAt === "number" && opened.expiresAt > now ? opened : null;
}

export function randomToken(): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(SESSION_CRYPTO.RANDOM_TOKEN_BYTES)));
}

/** The S256 code challenge of a PKCE verifier (RFC 7636 §4.2). */
export async function codeChallengeOf(verifier: string): Promise<string> {
  return toBase64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(verifier))));
}

/** Compares without stopping at the first difference, so timing says nothing about the content. */
export function isSameSecret(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let i = 0; i < left.length; i += 1) difference |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return difference === 0;
}
