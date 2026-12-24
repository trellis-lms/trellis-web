import { describe, expect, it } from "vitest";
import { isClozeAnswerCorrect, buildCloze } from "../videoStudy.cloze";
import { DICTATION_TOKEN_STATES as STATE } from "../videoStudy.constants";
import { compareDictation } from "../videoStudy.dictation";
import { hasReadingsService, segmentsWithReadings } from "../videoStudy.mapping";
import {
  matchingPieces,
  piecesFromPronunciation,
  pronunciationOf,
  pronunciationOfWord,
  readingGroups,
} from "../videoStudy.pronunciation";
import { SINTEL_JA, SINTEL_ZH, SINTEL_ZH_TW, ipaPieces } from "../videoStudy.pronunciation.fixtures";
import type { ReadingPiece } from "../videoStudy.types";

const { CORRECT, WRONG, UNCHECKED } = STATE;

/** `["今日", "きょう"]` is a read piece, a bare string has no reading, a third item marks doubt. */
const ja = (...items: (string | [string, string, "?"?])[]): ReadingPiece[] =>
  items.map((item) =>
    typeof item === "string"
      ? { text: item }
      : { text: item[0], readings: { kana: item[1] }, ...(item[2] ? { isUncertain: true } : {}) },
  );
const textOf = (pieces: readonly ReadingPiece[]) => pieces.map((piece) => piece.text).join("");

const statesOf = (typed: string, pieces: readonly ReadingPiece[]) => {
  const { accuracy, tokens } = compareDictation(typed, textOf(pieces), "ja", pieces);
  return { accuracy, states: new Set(tokens.map((token) => token.state)) };
};

describe("matchingPieces", () => {
  it.each([
    ["emoji", "今日は🎉です", ja(["今日", "きょう"], "は🎉です")],
    ["full-width digits", "１０時です", ja("１０", ["時", "じ"], "です")],
    ["line breaks", "今日は\nいい", ja(["今日", "きょう"], "は\nいい")],
  ])("takes pieces that spell a line with %s", (_name, text, pieces) => {
    expect(matchingPieces(text, pieces)).toBe(pieces);
    const groups = readingGroups(text, "ja", pieces);
    expect(groups.map((group) => group.parts.map((part) => part.text).join("")).join("")).toBe(text);
  });

  it.each([
    ["a changed line", "今日も"],
    ["a longer line", "今日は。"],
    ["a line break gone", "今日\nは"],
  ])("gives no reading, not a shifted one, for %s", (_name, text) => {
    const pieces = ja(["今日", "きょう"], "は");
    expect(matchingPieces(text, pieces)).toBeUndefined();
    expect(readingGroups(text, "ja", pieces).every((group) => group.reading === "")).toBe(true);
    expect(pronunciationOf(text, "ja", pieces)).toEqual([]);
  });
});

describe("readingGroups", () => {
  it("grows the group when a read piece crosses a token edge", () => {
    const groups = readingGroups("ice cream now", "en", [
      { text: "ice cream", readings: { ipa: "aɪs kriːm" } },
      { text: " now" },
    ]);
    expect(groups.map((group) => [group.start, group.tokens.map((token) => token.text).join("")])).toEqual([
      [0, "ice cream"],
      [3, " "],
      [4, "now"],
    ]);
    expect(groups[0]?.reading).toBe("aɪs kriːm");
  });

  it("cuts a piece without a reading at token edges", () => {
    const groups = readingGroups("one two", "en", [{ text: "one two" }]);
    expect(groups.map((group) => group.parts)).toEqual(
      ["one", " ", "two"].map((text) => [{ text, reading: "", isUncertain: false }]),
    );
  });

  it("keeps several pieces of one token apart and joins their readings", () => {
    const [zh] = readingGroups("黑暗", "zh", SINTEL_ZH[0]?.pieces?.slice(6, 8));
    expect(zh?.parts.map((part) => part.reading)).toEqual(["hēi", "àn"]);
    expect(zh?.reading).toBe("hēi àn");
    const [verb] = readingGroups("食べる", "ja", ja(["食", "た"], "べる"));
    expect(verb?.parts[0]?.text).toBe("食");
  });

  it("shows zhuyin from the same pieces for traditional Chinese", () => {
    const line = SINTEL_ZH_TW[0];
    expect(readingGroups(line?.text ?? "", "zh-TW", line?.pieces)[0]?.reading).toMatch(
      /\p{Script=Bopomofo}/u,
    );
  });
});

describe("the list a card keeps", () => {
  it.each([
    ["zh", SINTEL_ZH],
    ["zh-TW", SINTEL_ZH_TW],
    ["en", [{ text: "You are a fool, Scales.", pieces: ipaPieces("You are a fool, Scales.") }]],
  ])("lays back over the same %s words", (language, lines) => {
    for (const { text, pieces } of lines) {
      const list = pronunciationOf(text, language, pieces);
      const back = piecesFromPronunciation(text, language, list);
      expect(readingGroups(text, language, back).map((group) => group.reading)).toEqual(
        readingGroups(text, language, pieces).map((group) => group.reading),
      );
    }
  });

  it("is the whole kana for Japanese, and nothing when a kanji is unread", () => {
    expect(pronunciationOf("食べる", "ja", ja(["食", "た"], "べる"))).toEqual(["たべる"]);
    expect(pronunciationOf("食べ物", "ja", ja(["食", "た"], "べ物"))).toEqual([]);
  });

  it("takes only the saved word's own reading", () => {
    const segment = { text: SINTEL_ZH[0]?.text ?? "", pieces: SINTEL_ZH[0]?.pieces };
    expect(pronunciationOfWord(segment, "黑暗", "zh")).toEqual(["hēi", "àn"]);
    expect(pronunciationOfWord({ text: "今日は", pieces: ja(["今日", "きょう"], "は") }, "今", "ja")).toEqual(
      [],
    );
  });
});

describe("kana answers against pieces", () => {
  const today = ja(["今日", "きょう"], "は", ["暑", "あつ"], "いです");
  const eat = ja(["食", "た"], "べる");

  it.each([
    ["kana for every kanji", "きょうはあついです", today],
    ["kanji and kana mixed", "今日はあついです", today],
    ["今日は", "きょうは", ja(["今日", "きょう"], "は")],
    ["a reading across its okurigana", "たべる", eat],
    ["a reading longer than the length guess allows", "こころざし", ja(["志", "こころざし"])],
  ])("takes a sure reading as right (%s)", (_name, typed, pieces) => {
    expect(statesOf(typed, pieces)).toEqual({ accuracy: 100, states: new Set([CORRECT]) });
  });

  it.each([
    ["another reading", "こんにちはあついです", today],
    ["one kana off", "きょうはあちいです", today],
    ["a shorter reading", "きょはあついです", today],
  ])("marks %s wrong", (_name, typed, pieces) => {
    const { accuracy, states } = statesOf(typed, pieces);
    expect(accuracy).toBeLessThan(100);
    expect(states).toContain(WRONG);
    expect(states).not.toContain(UNCHECKED);
  });

  it("keeps a sure reading right next to a wrong kana", () => {
    const { tokens } = compareDictation("きょうわ", "今日は", "ja", ja(["今日", "きょう"], "は"));
    expect(tokens[0]).toEqual({ text: "今日", state: CORRECT });
  });

  it.each([
    ["an uncertain reading", "いきます", ja(["行", "い", "?"], "きます")],
    ["an uncertain reading typed otherwise", "ゆきます", ja(["行", "い", "?"], "きます")],
    ["no reading", "いきます", ja("行きます")],
    ["a stretch off the piece edges", "こん日", ja(["今日", "きょう"])],
  ])("leaves %s unchecked", (_name, typed, pieces) => {
    const { accuracy, states } = statesOf(typed, pieces);
    expect(states).toContain(UNCHECKED);
    expect(accuracy).toBe(100);
  });

  it("falls back to unchecked when the pieces are for another line", () => {
    expect(compareDictation("あす", "今日", "ja", ja(["明日", "あす"])).tokens[0]?.state).toBe(UNCHECKED);
  });

  it("checks a blank against its own piece", () => {
    const blank = buildCloze("食べる", "ja", 1, eat).find((part) => part.kind === "blank");
    if (!blank) throw new Error("no blank");
    expect(blank.answer).toBe("食べる");
    expect(isClozeAnswerCorrect("たべる", blank.answer, "ja", blank.pieces)).toBe(true);
    expect(isClozeAnswerCorrect("たぺる", blank.answer, "ja", blank.pieces)).toBe(false);
    expect(isClozeAnswerCorrect("とうきょう", "東京", "ja", ja(["東京", "とうきょう"]))).toBe(true);
    expect(isClozeAnswerCorrect("ひがしきょう", "東京", "ja", ja(["東京", "とうきょう"]))).toBe(false);
  });

  it("reads a numeral written in kanji", () => {
    expect(statesOf("さんにんできた", ja(["三人", "さんにん"], "で", ["来", "き"], "た")).accuracy).toBe(100);
  });

  it("stays quick on a long line", () => {
    const pieces = Array.from({ length: 60 }, () => SINTEL_JA.flatMap((line) => line.pieces ?? []))
      .flat()
      .slice(0, 600);
    const typed = pieces.map((piece) => piece.readings?.kana ?? piece.text).join("");
    const started = performance.now();
    compareDictation(typed, textOf(pieces), "ja", pieces);
    expect(performance.now() - started).toBeLessThan(5000);
  });
});

describe("the backend's reading lines", () => {
  const segments = [
    { startMs: 0, endMs: 1, text: "今日は" },
    { startMs: 1, endMs: 2, text: "行きます" },
  ];
  const lines = [
    {
      pieces: [
        { text: "今日", readings: { kana: "きょう" }, uncertain: false },
        { text: "は", uncertain: false },
      ],
    },
    {
      pieces: [
        { text: "行", readings: { kana: "い" }, uncertain: true },
        { text: "きます", uncertain: false },
      ],
    },
  ];

  it("gives each segment its own line", () => {
    const read = segmentsWithReadings(segments, lines);
    expect(read.map((segment) => textOf(segment.pieces ?? []))).toEqual(["今日は", "行きます"]);
    expect(read[1]?.pieces?.[0]?.isUncertain).toBe(true);
  });

  it.each([
    ["too few lines", lines.slice(0, 1)],
    ["lines in another order", lines.toReversed()],
  ])("uses none of %s", (_name, other) => {
    expect(segmentsWithReadings(segments, other)).toBe(segments);
  });

  it.each(["ja", "ja-JP", "zh", "zh-CN", "zh-Hans", "zh-SG"])("asks for %s", (tag) => {
    expect(hasReadingsService(tag)).toBe(true);
  });

  it.each(["zh-TW", "zh-Hant", "zh-HK", "ja-Latn", "yue", "en", "jam"])("does not ask for %s", (tag) => {
    expect(hasReadingsService(tag)).toBe(false);
  });
});
