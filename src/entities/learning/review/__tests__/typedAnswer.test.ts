import { describe, expect, it } from "vitest";
import { typedAnswerResult } from "../review.answers";
import { TYPED_ANSWER_RESULTS } from "../review.constants";
import type { ReviewCard } from "../review.types";

const card = (language: string, surface: string, lemma = surface, pronunciation: string[] = []) =>
  ({ language, surface, lemma, pronunciation }) as ReviewCard;

const { RIGHT, NEAR, WRONG } = TYPED_ANSWER_RESULTS;

describe("typedAnswerResult", () => {
  it.each([
    [card("vi", "Hòa bình"), "hoà bình", RIGHT],
    [card("vi", "má"), "ma", NEAR],
    [card("vi", "đa"), "da", NEAR],
    [card("vi", "má"), "bố", WRONG],
    [card("es", "año"), "ano", NEAR],
    [card("de", "schön"), "schon", NEAR],
    [card("de", "schön"), "schoen", RIGHT],
    [card("en", "ran", "run"), "run", RIGHT],
    [card("en", "year"), "ear", WRONG],
    [card("ja", "がき"), "かき", NEAR],
    [card("ja", "カレー"), "かれー", RIGHT],
    [card("ja", "カレー"), "カレ", WRONG],
    [card("ja", "切符", "切符", ["きっぷ"]), "きっぷ", RIGHT],
    [card("ja", "切符", "切符", ["きっぷ"]), "キップ", RIGHT],
    [card("ja", "切符", "切符", ["きっぷ"]), "きぷ", WRONG],
    // Without a stored reading there is nothing to check a flashcard's kana against.
    [card("ja", "切符"), "きっぷ", WRONG],
    [card("zh", "說"), "说", RIGHT],
    [card("zh", "买"), "卖", WRONG],
    [card("ru", "мой"), "мои", NEAR],
    [card("en", "tea"), "  ", WRONG],
    [card("en", "tea"), "!?", WRONG],
    // One number word is also an ordinary word, so digits do not answer it.
    [card("vi", "năm"), "5", WRONG],
    [card("vi", "năm"), "năm", RIGHT],
    [card("en", "five"), "5", WRONG],
    [card("zh", "三"), "3", WRONG],
    [card("en", "5"), "five", RIGHT],
    [card("vi", "mười năm"), "10 năm", RIGHT],
  ])("%o typed %s is %s", (word, typed, result) => {
    expect(typedAnswerResult(typed, word)).toBe(result);
  });
});
