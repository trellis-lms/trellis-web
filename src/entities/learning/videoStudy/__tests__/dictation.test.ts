import { describe, expect, it } from "vitest";
import { buildCloze, isClozeAnswerCorrect } from "../videoStudy.cloze";
import { DICTATION_TOKEN_STATES as STATE } from "../videoStudy.constants";
import { compareDictation } from "../videoStudy.dictation";

const marks = (typed: string, original: string, language: string) => {
  const { tokens, accuracy } = compareDictation(typed, original, language);
  return { accuracy, tokens: tokens.map((token) => `${token.text}:${token.state}`) };
};
const { CORRECT, WRONG, MISSING, EXTRA, UNCHECKED, ACCENT } = STATE;

describe("compareDictation", () => {
  it("marks a missing word and keeps the later ones", () => {
    expect(marks("I like tea", "I really like tea.", "en")).toEqual({
      accuracy: 75,
      tokens: [`I:${CORRECT}`, `really:${MISSING}`, `like:${CORRECT}`, `tea.:${CORRECT}`],
    });
  });

  it("shows an extra word without lowering the score", () => {
    expect(marks("I do like tea", "I like tea", "en")).toEqual({
      accuracy: 100,
      tokens: [`I:${CORRECT}`, `do:${EXTRA}`, `like:${CORRECT}`, `tea:${CORRECT}`],
    });
  });

  it("shows a wrong word next to what was typed", () => {
    expect(marks("I like coffee", "I like tea", "en").tokens.slice(2)).toEqual([
      `tea:${WRONG}`,
      `coffee:${EXTRA}`,
    ]);
  });

  it("counts word order", () => {
    expect(marks("bites dog man", "man bites dog", "en").accuracy).toBe(67);
  });

  it.each([
    ["en", "we should leave the house before noon", "we should leave house the before noon", 7],
    ["zh", "我们明天早上去北京看朋友", "我们明天早上去京北看朋友", 12],
  ])("keeps one of two swapped %s units and every other", (language, original, typed, total) => {
    const { tokens, accuracy } = compareDictation(typed, original, language);
    expect(accuracy).toBe(Math.round(((total - 1) / total) * 100));
    expect(tokens.filter((token) => token.state === WRONG || token.state === MISSING)).toHaveLength(1);
  });

  it("shows a plain wrong word in the middle as wrong, then what was typed", () => {
    expect(marks("we leave a house", "we leave the house", "en").tokens).toEqual([
      `we:${CORRECT}`,
      `leave:${CORRECT}`,
      `the:${WRONG}`,
      `a:${EXTRA}`,
      `house:${CORRECT}`,
    ]);
  });

  it("tells an accent slip from a wrong word, and counts neither as right", () => {
    expect(marks("el esta aqui", "Él está aquí", "es")).toEqual({
      accuracy: 0,
      tokens: [
        `Él:${ACCENT}`,
        `el:${EXTRA}`,
        `está:${ACCENT}`,
        `esta:${EXTRA}`,
        `aquí:${ACCENT}`,
        `aqui:${EXTRA}`,
      ],
    });
    expect(marks("un ano", "un año", "es").tokens).toEqual([`un:${CORRECT}`, `año:${WRONG}`, `ano:${EXTRA}`]);
  });

  it.each([
    ["en", "Hello there"],
    ["ja", "今日は暑いです"],
    ["zh", "他说他会来"],
    ["ko", "할 수 있어요"],
  ])("gives an empty %s answer nothing", (language, original) => {
    const { accuracy, tokens } = compareDictation("", original, language);
    expect(accuracy).toBe(0);
    expect(tokens.every((token) => token.state === MISSING)).toBe(true);
  });

  it.each([
    ["vi", "Tôi có hai mươi mốt con mèo.", "tôi có 21 con mèo"],
    ["vi", "Tôi có 21 con mèo", "tôi có hai mươi mốt con mèo"],
    ["en", "I have twenty-one dogs", "I have 21 dogs"],
    ["en", "It's 10 percent", "it's 10%"],
    ["zh", "百分之五十的人", "50%的人"],
    ["zh", "他說他會來。", "他说他会来"],
    ["ko", "세 시에 만나요", "3시에만나요"],
    ["ko", "할 수 있어요", "할수 있어요"],
    ["es", "Son treinta y uno.", "son 31"],
    ["pt", "cinquenta por cento", "50%"],
    ["it", "perché è così", "perche' e' cosi'"],
  ])("lines up spellings of different lengths (%s: %s)", (language, original, typed) => {
    const { accuracy, tokens } = compareDictation(typed, original, language);
    expect(accuracy).toBe(100);
    expect(tokens.map((token) => token.state).filter((state) => state !== CORRECT)).toEqual([]);
    // The sentence is shown as it was written, not as the learner spelled it.
    expect(tokens.map((token) => token.text).join("")).toBe(original.replaceAll(" ", ""));
  });

  it("keeps the score honest when a tone is wrong", () => {
    expect(marks("ban", "bạn", "vi")).toEqual({ accuracy: 0, tokens: [`bạn:${WRONG}`, `ban:${EXTRA}`] });
  });

  it("marks a wrong kanji wrong", () => {
    const { accuracy, tokens } = compareDictation("東亰に行く", "東京に行く", "ja");
    expect(accuracy).toBe(80);
    expect(tokens.some((token) => token.state === UNCHECKED)).toBe(false);
    expect(tokens.some((token) => token.state === WRONG)).toBe(true);
  });

  it.each([
    ["今日は暑いですね", "きょうはあついですね"],
    ["私は学生です", "わたしはがくせいです"],
    ["お腹空いた", "おなかすいた"],
    ["聞き", "きき"],
    ["一人で来る", "ひとりでくる"],
    ["勉強する", "べんきょうする"],
  ])("takes kana for kanji as not checked (%s)", (original, typed) => {
    const { accuracy, tokens } = compareDictation(typed, original, "ja");
    expect(accuracy).toBe(100);
    expect(tokens.some((token) => token.state === UNCHECKED)).toBe(true);
    expect(tokens.every((token) => token.state === UNCHECKED || token.state === CORRECT)).toBe(true);
  });

  it.each([
    ["too long", "私です", "あいうえおかです"],
    ["shorter than one kana a kanji", "勉強する", "べする"],
    ["written in katakana", "私です", "ワタシです"],
    ["holding another kanji", "先生です", "せん正です"],
    ["replacing digits", "10時です", "じゅうじです"],
    ["next to a wrong kana", "学校に行く", "がっこうへいく"],
  ])("does not take a reading that is %s", (_name, original, typed) => {
    const { accuracy, tokens } = compareDictation(typed, original, "ja");
    expect(accuracy).toBeLessThan(100);
    expect(tokens.some((token) => token.state === WRONG || token.state === MISSING)).toBe(true);
  });

  it("does not take kana for kanji outside Japanese", () => {
    expect(compareDictation("わたし", "我", "zh").accuracy).toBe(0);
  });
});

describe("isClozeAnswerCorrect", () => {
  it.each([
    ["vi", "hoà", "Hòa"],
    ["zh", "他说", "他說"],
    ["ja", "10時", "十時"],
    ["ja", "とうきょう", "東京"],
    ["ja", "たべる", "食べる"],
    ["ko", "할수있어요", "할 수 있어요"],
    ["en", "okay", "OK"],
  ])("accepts %s %s for %s", (language, typed, answer) => {
    expect(isClozeAnswerCorrect(typed, answer, language)).toBe(true);
  });

  it.each([
    ["vi", "ma", "má"],
    ["ja", "", "東京"],
    ["ja", "とうきょうと", "京"],
    ["ja", "東亰", "東京"],
    ["ja", "たべた", "食べる"],
    ["zh", "卖", "买"],
    ["en", "tea please", "tea"],
    ["en", "", "tea"],
  ])("rejects %s %s for %s", (language, typed, answer) => {
    expect(isClozeAnswerCorrect(typed, answer, language)).toBe(false);
  });
});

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
