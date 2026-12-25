import { describe, expect, it } from "vitest";
import { splitLinks } from "../links";

const URL_A = "https://example.test/a";
const URL_B = "http://example.test/b?x=1&y=2#part";
const link = (address: string) => ({ text: address, href: address });
const linksIn = (text: string) => splitLinks(text).flatMap((part) => (part.href ? [part.href] : []));
const joined = (text: string) =>
  splitLinks(text)
    .map((part) => part.text)
    .join("");

describe("splitting text around web addresses", () => {
  it("returns plain text as one part, and nothing for empty text", () => {
    expect(splitLinks("No address here.")).toEqual([{ text: "No address here." }]);
    expect(splitLinks("")).toEqual([]);
  });

  it("links one address inside a sentence", () => {
    expect(splitLinks(`Read ${URL_A} today`)).toEqual([{ text: "Read " }, link(URL_A), { text: " today" }]);
  });

  it("links several addresses, also at both ends of the text", () => {
    expect(splitLinks(`${URL_A} and ${URL_B}`)).toEqual([link(URL_A), { text: " and " }, link(URL_B)]);
  });

  it.each([".", ",", ")", "!", "?", ").", "!!!", '"'])(
    "leaves %s after an address out of the link",
    (tail) => {
      expect(splitLinks(`(see ${URL_A}${tail}`)).toEqual([{ text: "(see " }, link(URL_A), { text: tail }]);
    },
  );

  it("accepts an upper-case scheme", () => {
    expect(linksIn("HTTPS://example.test/A")).toEqual(["HTTPS://example.test/A"]);
  });

  it.each([
    "javascript:alert(1)",
    "JavaScript:alert(document.domain)",
    "data:text/html,<script>alert(1)</script>",
    "ftp://example.test/file",
    "file:///tmp/sample",
    "mailto:someone@example.test",
    "//example.test/a",
    "www.example.test",
    "https://",
    "https://.",
  ])("never links %s", (text) => {
    expect(linksIn(text)).toEqual([]);
    expect(joined(text)).toBe(text);
  });

  it("gives a link only web addresses, even next to a script address", () => {
    const text = `javascript:alert(1) data:text/plain,x ${URL_A}`;

    expect(linksIn(text)).toEqual([URL_A]);
  });

  it("keeps HTML as the characters that were typed", () => {
    const text = '<img src=x onerror="alert(1)"> <b>bold</b> &amp;';

    expect(splitLinks(text)).toEqual([{ text }]);
  });

  it("ends a link at full-width punctuation", () => {
    expect(linksIn(`看${URL_A}，然后（${URL_B}）。`)).toEqual([URL_A, URL_B]);
  });

  it("keeps a bracket the address opened itself, not the one around it", () => {
    expect(linksIn(`(${URL_A}_(b)) ${URL_A}_(b).`)).toEqual([`${URL_A}_(b)`, `${URL_A}_(b)`]);
  });

  it("ends a link at a quote or an angle bracket", () => {
    expect(linksIn(`<a href="${URL_A}">x</a>`)).toEqual([URL_A]);
  });

  it("ends a link at a line break and keeps the breaks", () => {
    expect(splitLinks(`first\n${URL_A}\r\nlast`)).toEqual([
      { text: "first\n" },
      link(URL_A),
      { text: "\r\nlast" },
    ]);
  });

  it.each([
    "",
    "plain",
    `  ${URL_A}  `,
    `(${URL_A}), "${URL_B}"!\n\n- ${URL_A}.`,
    `<a href="${URL_A}">x</a>`,
    `https:// ${URL_A}${URL_B} 😀 http://.`,
  ])("gives the original text back when the parts are joined: %j", (text) => {
    expect(joined(text)).toBe(text);
  });
});
