import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";
import { YOUTUBE_HOSTS } from "../../src/shared/constants/youtube.constants";

/** What no screen may print: codes, holes left by missing data and identifiers meant for the machine. */
const HOSTILE =
  /\b[A-Z]{3,}_[A-Z_]{3,}\b|\bMISSING_MESSAGE\b|\[object Object\]|\bundefined\b|\bNaN\b|\bnull\b|\bInvalid Date\b|\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b|(?:\bID\b\s*[:#]?|#)\s*\d+\b/g;

const NOT_FOUND = "status of 404";
/** YouTube has no sharp thumbnail for a video that is not HD; the tile then draws the smaller one. */
const NO_SHARP_THUMBNAIL = new RegExp(`^${YOUTUBE_HOSTS.image}/vi/[\\w-]+/maxresdefault\\.jpg$`);
/** Asking for a video that is not in the learner's library yet: the screen then adds it. */
export const NOT_IN_LIBRARY = /\/api\/video-study\/me\/videos\/[^/]+$/;
/** Asking for a translation that nobody has requested yet. */
const NO_TRANSLATION_REQUEST = /\/api\/video-transcripts\/\d+\/translation-requests\/[\w-]+$/;
/** A walk that opens a screen every second asks for the notification stream more often than a person can. */
const STREAM = "/api/notification-inbox/stream";
const isExpected = (text: string, url: string) => {
  const address = url.split("?", 1)[0] ?? "";
  if (text.includes("status of 429")) return address.endsWith(STREAM);
  return (
    text.includes(NOT_FOUND) &&
    (NO_SHARP_THUMBNAIL.test(url) || NOT_IN_LIBRARY.test(address) || NO_TRANSLATION_REQUEST.test(address))
  );
};

/** Every console error and uncaught error of a page from now on, with where the person was. */
export function watchErrors(page: Page, errors: string[], where: () => string = () => page.url()): void {
  page.on("console", (message) => {
    const { url } = message.location();
    // The player is YouTube's own frame; what it logs is not this app's.
    if (message.type() === "error" && !isExpected(message.text(), url) && !url.includes("youtube"))
      errors.push(`${where()}: ${message.text()} ${url}`);
  });
  page.on("pageerror", (error) => errors.push(`${where()}: ${error.message}`));
}

/** Everything a person reads or hears on the screen, one entry per text node or label. */
export const screenTexts = (page: Page) =>
  page.evaluate(() => {
    const found = [document.title];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!parent || parent.closest("script, style, noscript, template")) continue;
      if (parent.checkVisibility()) found.push(node.textContent ?? "");
    }
    for (const element of document.body.querySelectorAll("[aria-label], [placeholder], [title], [alt]")) {
      for (const name of ["aria-label", "placeholder", "title", "alt"])
        found.push(element.getAttribute(name) ?? "");
    }
    return found.map((text) => text.replace(/\s+/g, " ").trim()).filter(Boolean);
  });

export const hostileIn = (texts: readonly string[]) => [
  ...new Set(texts.flatMap((text) => (text.match(HOSTILE) ? [text.slice(0, 160)] : []))),
];

type Messages = { [key: string]: string | Messages };

function flatten(value: Messages, prefix: string, into: Map<string, string>) {
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === "string") into.set(`${prefix}.${key}`, entry);
    else flatten(entry, `${prefix}.${key}`, into);
  }
}

function catalogue(locale: string) {
  const folder = path.join(process.cwd(), "src/i18n/messages", locale);
  const messages = new Map<string, string>();
  for (const file of readdirSync(folder))
    flatten(JSON.parse(readFileSync(path.join(folder, file), "utf8")) as Messages, file, messages);
  return messages;
}

/** The catalogue's English wordings that this language words differently: seeing one is a missed translation. */
export function untranslated(locale: string): ReadonlySet<string> {
  const english = catalogue("en");
  const local = catalogue(locale);
  const used = new Set(local.values());
  return new Set(
    [...english]
      .filter(([key, text]) => /[a-z]{2}/i.test(text) && !text.includes("{") && local.get(key) !== text)
      .map(([, text]) => text)
      .filter((text) => !used.has(text)),
  );
}

/** A line that reads as an English sentence, whoever wrote it; names and titles are left alone. */
export const englishSentences = (texts: readonly string[]) => [
  ...new Set(
    texts.filter((text) => /\b(the|this|your|you|is|are|not|was|with|please|could|cannot)\b/i.test(text)),
  ),
];
