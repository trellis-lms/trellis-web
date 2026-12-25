import { describe, expect, it } from "vitest";
import { ALIGNMENT_STEPS, alignAnswer, isAccentSlip, isSameAnswer } from "../answerAlignment";

/** The textbook recurrence, kept apart from the code under test. */
function commonLength(a: readonly string[], b: readonly string[]): number {
  let previous = new Array<number>(b.length + 1).fill(0);
  for (const unit of a) {
    const row = [0];
    b.forEach((other, j) => {
      row.push(unit === other ? (previous[j] ?? 0) + 1 : Math.max(previous[j + 1] ?? 0, row[j] ?? 0));
    });
    previous = row;
  }
  return previous[b.length] ?? 0;
}

/** Every list of up to `longest` units from a small alphabet, so repeats and swaps are all met. */
function listsOf(alphabet: readonly string[], longest: number): string[][] {
  let grown: string[][] = [[]];
  const all: string[][] = [[]];
  for (let length = 1; length <= longest; length += 1) {
    grown = grown.flatMap((list) => alphabet.map((unit) => [...list, unit]));
    all.push(...grown);
  }
  return all;
}

describe("alignAnswer", () => {
  it.each([
    ["es", ["uno", "dos", "tres"], " "],
    ["zh", ["天", "地", "人"], ""],
  ])("matches as many %s units as the longest common subsequence", (language, alphabet, joiner) => {
    const lists = listsOf(alphabet, 4);
    const short = lists.flatMap((original) =>
      lists.flatMap((typed) => {
        const { steps } = alignAnswer(typed.join(joiner), original.join(joiner), language);
        const same = steps.filter((step) => step.kind === ALIGNMENT_STEPS.SAME).length;
        return same === commonLength(original, typed) ? [] : [{ original, typed, same }];
      }),
    );
    expect(short).toEqual([]);
  });
});

describe("isSameAnswer with numbers", () => {
  it.each([
    ["es", "dos horas", "2 horas"],
    ["es", "treinta y uno", "31"],
    ["es", "veintiún años", "21 años"],
    ["es", "una casa", "1 casa"],
    ["es", "cien", "100"],
    ["es", "cincuenta por ciento", "50%"],
    ["es", "tengo un perro y 1 gato", "tengo un perro y un gato"],
    ["pt", "duas horas", "2 horas"],
    ["pt", "trinta e um", "31"],
    ["pt", "vinte por cento", "20%"],
    ["it", "ventuno", "21"],
    ["it", "ventitré anni", "23 anni"],
    ["it", "ventitre' anni", "23 anni"],
    ["it", "trentotto", "38"],
    ["it", "cinquanta per cento", "50%"],
    ["ru", "двадцать один", "21"],
    ["ru", "в двух словах", "в 2 словах"],
    ["ru", "четырёх", "4"],
    ["ru", "пятьюдесятью", "50"],
    ["ru", "сто процентов", "100%"],
  ])("%s: %s is %s, both ways", (language, words, digits) => {
    expect(isSameAnswer(words, digits, language)).toBe(true);
    expect(isSameAnswer(digits, words, language)).toBe(true);
  });

  it.each([
    ["pt", "dois", "duas"],
    ["pt", "2 dois", "2 duas"],
    ["es", "treinta y dos", "31"],
    ["es", "veinte", "2"],
    ["es", "uno coma cinco", "1.5"],
    ["ru", "два", "две"],
    ["it", "tre", "13"],
    ["de", "zwei", "2"],
  ])("%s: %s is not %s", (language, a, b) => {
    expect(isSameAnswer(a, b, language)).toBe(false);
    expect(isSameAnswer(b, a, language)).toBe(false);
  });
});

describe("isAccentSlip", () => {
  it.each([
    ["es", "esta", "está"],
    ["es", "pinguino", "pingüino"],
    ["it", "perche", "perché"],
    ["pt", "nao", "não"],
    ["pt", "faca", "faça"],
    ["fr", "francais", "français"],
    ["fr", "peche", "pêche"],
    ["de", "schon", "schön"],
    ["ru", "мои", "мой"],
  ])("%s: %s for %s", (language, typed, original) => {
    expect(isAccentSlip(typed, original, language)).toBe(true);
  });

  it.each([
    ["es", "ano", "año"],
    ["es", "solo", "sólo"],
    ["es", "casa", "cosa"],
    ["it", "citta'", "città"],
    ["vi", "ma", "má"],
    ["ja", "かき", "がき"],
    ["ko", "달", "탈"],
    ["zh", "mǎi", "mài"],
    ["en", "resume", "résumé"],
  ])("%s: %s is no slip for %s", (language, typed, original) => {
    expect(isAccentSlip(typed, original, language)).toBe(false);
  });
});
