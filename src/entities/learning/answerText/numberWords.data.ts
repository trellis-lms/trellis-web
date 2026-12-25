/*
 * Number words from 0 to 100 for the languages where a comparison may turn them into digits. Forms of
 * one value are listed together although they are not said alike ("dois", "duas"): the comparison only
 * ever matches them with digits, never with each other.
 */
export type NumberWords = readonly (readonly [words: string, value: number])[];

/** `words[i]` lists the forms of `values[i]`, separated by spaces. */
const listed = (words: readonly string[], values: readonly number[]) =>
  words.flatMap((forms, i) => forms.split(" ").map((word) => [word, values[i] ?? 0] as const));

const upTo = (last: number) => Array.from({ length: last + 1 }, (_, value) => value);
const ROUND_TENS = [30, 40, 50, 60, 70, 80, 90];

/** Every ten followed by every unit from 1 to 9, with what the language says between them. */
function compounds(tens: NumberWords, ones: NumberWords, link: string): NumberWords {
  return tens.flatMap(([ten, tenValue]) =>
    ones
      .filter(([, value]) => value >= 1 && value <= 9)
      .map(([one, value]) => [`${ten}${link}${one}`, tenValue + value] as const),
  );
}

function spanish(): NumberWords {
  const small = listed(
    [
      "cero",
      "uno un una",
      "dos",
      "tres",
      "cuatro",
      "cinco",
      "seis",
      "siete",
      "ocho",
      "nueve",
      "diez",
      "once",
      "doce",
      "trece",
      "catorce",
      "quince",
      "dieciséis",
      "diecisiete",
      "dieciocho",
      "diecinueve",
      "veinte",
      "veintiuno veintiún veintiuna",
      "veintidós",
      "veintitrés",
      "veinticuatro",
      "veinticinco",
      "veintiséis",
      "veintisiete",
      "veintiocho",
      "veintinueve",
    ],
    upTo(29),
  );
  const tens = listed(
    ["treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"],
    ROUND_TENS,
  );
  // "ciento" is left out: it is 100 only inside a larger number, and part of "por ciento".
  return [...small, ...tens, ...compounds(tens, small, " y "), ["cien", 100]];
}

function portuguese(): NumberWords {
  const small = listed(
    [
      "zero",
      "um uma",
      "dois duas",
      "três",
      "quatro",
      "cinco",
      "seis",
      "sete",
      "oito",
      "nove",
      "dez",
      "onze",
      "doze",
      "treze",
      "catorze quatorze",
      "quinze",
      "dezesseis dezasseis",
      "dezessete dezassete",
      "dezoito",
      "dezenove dezanove",
    ],
    upTo(19),
  );
  const tens = listed(
    ["vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"],
    [20, ...ROUND_TENS],
  );
  return [...small, ...tens, ...compounds(tens, small, " e "), ["cem", 100]];
}

/** Italian writes a compound as one word: the ten drops its vowel before "uno" and "otto". */
function italian(): NumberWords {
  const small = listed(
    [
      "zero",
      "uno un una",
      "due",
      "tre",
      "quattro",
      "cinque",
      "sei",
      "sette",
      "otto",
      "nove",
      "dieci",
      "undici",
      "dodici",
      "tredici",
      "quattordici",
      "quindici",
      "sedici",
      "diciassette",
      "diciotto",
      "diciannove",
    ],
    upTo(19),
  );
  const tens = listed(
    ["venti", "trenta", "quaranta", "cinquanta", "sessanta", "settanta", "ottanta", "novanta"],
    [20, ...ROUND_TENS],
  );
  const endings = listed(
    ["uno un una", "due", "tré", "quattro", "cinque", "sei", "sette", "otto", "nove"],
    upTo(9).slice(1),
  );
  const joined = tens.flatMap(([ten, tenValue]) =>
    endings.map(
      ([one, value]) => [`${/^[uo]/.test(one) ? ten.slice(0, -1) : ten}${one}`, tenValue + value] as const,
    ),
  );
  return [...small, ...tens, ...joined, ["cento", 100]];
}

/** Russian declines its numbers, so each value lists its case forms. */
function russian(): NumberWords {
  const teens = [
    "одиннадцат",
    "двенадцат",
    "тринадцат",
    "четырнадцат",
    "пятнадцат",
    "шестнадцат",
    "семнадцат",
    "восемнадцат",
    "девятнадцат",
    "двадцат",
  ];
  const small = listed(
    [
      "ноль нуль ноля нуля нолю нулю нолём нулём ноле нуле",
      "один одна одно одного одной одному одним одном одну одни одних одними",
      "два две двух двум двумя",
      "три трёх трём тремя",
      "четыре четырёх четырём четырьмя",
      "пять пяти пятью",
      "шесть шести шестью",
      "семь семи семью",
      "восемь восьми восемью восьмью",
      "девять девяти девятью",
      "десять десяти десятью",
      ...teens.map((stem) => `${stem}ь ${stem}и ${stem}ью`),
    ],
    upTo(20),
  );
  const tens = [
    ...small.filter(([, value]) => value === 20),
    ...listed(
      [
        "тридцать тридцати тридцатью",
        "сорок сорока",
        "пятьдесят пятидесяти пятьюдесятью",
        "шестьдесят шестидесяти шестьюдесятью",
        "семьдесят семидесяти семьюдесятью",
        "восемьдесят восьмидесяти восемьюдесятью восьмьюдесятью",
        "девяносто девяноста",
      ],
      ROUND_TENS,
    ),
  ];
  const round = tens.filter(([, value]) => value !== 20);
  return [...small, ...round, ...compounds(tens, small, " "), ["сто", 100], ["ста", 100]];
}

export const NUMBER_WORDS = {
  es: spanish(),
  it: italian(),
  pt: portuguese(),
  ru: russian(),
} as const;
