import { describe, expect, it } from "vitest";
import { buildCloze } from "../videoStudy.cloze";

const blanksOf = (text: string, language: string) =>
  buildCloze(text, language, 20).flatMap((part) => (part.kind === "blank" ? [part.answer] : []));

describe("buildCloze", () => {
  it.each([
    ["en", "They would have been there with your brother", ["brother"]],
    ["es", "Porque nosotros tenemos una casa para nuestros hijos", ["casa", "hijos"]],
    ["it", "Questa è la casa della nostra famiglia", ["casa", "famiglia"]],
    ["pt", "Porque você também mora pela cidade", ["mora", "cidade"]],
    ["ru", "Это книга, которую мы читали, чтобы учиться", ["книга", "читали", "учиться"]],
    ["ru", "Дом, который стоит после этого моста", ["стоит", "моста"]],
    ["fr", "Nous sommes avec leurs amis dans cette maison", ["amis", "maison"]],
    ["de", "Aber diese Kinder haben keine Schule", ["Kinder", "Schule"]],
  ])("hides no %s function word", (language, text, blanks) => {
    expect(blanksOf(text, language)).toEqual(blanks);
  });

  it.each([
    ["it", "Un bicchiere dell'acqua", ["bicchiere", "acqua"]],
    ["fr", "Voici l’homme aujourd'hui", ["Voici", "homme", "aujourd'hui"]],
  ])("keeps an elided %s article in view", (language, text, blanks) => {
    expect(blanksOf(text, language)).toEqual(blanks);
    const parts = buildCloze(text, language, 20);
    expect(parts.map((part) => (part.kind === "blank" ? part.answer : part.text)).join("")).toBe(text);
  });
});
