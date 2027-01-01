import { describe, expect, it } from "vitest";
import { tokenizeText, wordsOf } from "../videoStudy.selectors";
import { lookupWord } from "../videoStudy.words";

/** A real caption line per language, a word a learner would tap in it, and the words it splits into. */
const LINES = [
  ["en", "It's a well-known fact, isn't it?", ["It's", "a", "well", "known", "fact", "isn't", "it"]],
  ["zh", "今天天气很好。", ["今天", "天气", "很好"]],
  ["zh-TW", "今天天氣很好。", ["今天", "天氣", "很好"]],
  ["ko", "저는 학교에 갑니다.", ["저는", "학교에", "갑니다"]],
  ["ja", "今日はいい天気ですね。", ["今日", "は", "いい", "天気", "です", "ね"]],
  ["fr", "L'homme arrive aujourd'hui.", ["L'homme", "arrive", "aujourd'hui"]],
  ["de", "Das Wetter ist heute schön.", ["Das", "Wetter", "ist", "heute", "schön"]],
  ["es", "¿Hace buen tiempo hoy?", ["Hace", "buen", "tiempo", "hoy"]],
  ["pt", "O tempo está bom hoje.", ["O", "tempo", "está", "bom", "hoje"]],
  ["it", "Oggi è un'altra bella giornata.", ["Oggi", "è", "un'altra", "bella", "giornata"]],
  ["ru", "Сегодня хорошая погода.", ["Сегодня", "хорошая", "погода"]],
  ["vi", "Hôm nay trời đẹp.", ["Hôm", "nay", "trời", "đẹp"]],
] as const;

describe("the words of a caption line", () => {
  it.each(LINES)("%s: splits into real words and leaves punctuation out", (language, line, words) => {
    expect(wordsOf(line, language)).toEqual(words);
  });
});

describe("the word looked up for a press", () => {
  const press = (language: string, line: string, pressed: string) => {
    const index = tokenizeText(line, language).findIndex((token) => token.text === pressed);
    return lookupWord(line, language, index, pressed);
  };

  it("is the whole hyphenated compound", () => {
    expect(press("en", "It's a well-known fact.", "known")).toBe("well-known");
    expect(press("de", "Eine E-Mail kommt.", "Mail")).toBe("E-Mail");
  });

  it("drops a French or Italian elided article only", () => {
    expect(press("fr", "L'homme arrive.", "L'homme")).toBe("homme");
    expect(press("fr", "Il vient aujourd'hui.", "aujourd'hui")).toBe("aujourd'hui");
    expect(press("it", "È un'altra storia.", "un'altra")).toBe("altra");
    expect(press("en", "It isn't here.", "isn't")).toBe("isn't");
  });

  it("is what was pressed when that is several tokens", () => {
    expect(lookupWord("今日はいい天気", "ja", 0, "今日は")).toBe("今日は");
  });
});
