export type TextPart = { text: string; href?: string };

/** Quotes, angle brackets and full-width punctuation are never written inside an address. */
const WEB_ADDRESS = /https?:\/\/[^\s<>"“”‘’、。，；：！？（）《》「」『』【】]+/gi;
/** Closes the sentence around an address rather than belonging to it. */
const TRAILING = /[.,;:!?')\]}]$/;

/** Cuts the sentence's own punctuation; a bracket opened inside the address stays with it. */
function trimmed(address: string): string {
  let end = address;
  while (TRAILING.test(end) && !closesOwnBracket(end)) end = end.slice(0, -1);
  return end;
}

function closesOwnBracket(address: string): boolean {
  return address.endsWith(")") && address.split("(").length >= address.split(")").length;
}

/** Splits plain text around the web addresses in it, so they can be shown as links. */
export function splitLinks(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let end = 0;
  for (const match of text.matchAll(WEB_ADDRESS)) {
    const address = trimmed(match[0]);
    if (!URL.canParse(address)) continue;
    if (match.index > end) parts.push({ text: text.slice(end, match.index) });
    parts.push({ text: address, href: address });
    end = match.index + address.length;
  }
  if (end < text.length) parts.push({ text: text.slice(end) });
  return parts;
}
