import { ANSWER_LANGUAGES } from "@/entities/learning/answerText/answerText.constants";

/** The letters an English or Vietnamese keyboard lacks, in the order the language lists them. */
export const LETTER_KEYS: Readonly<Record<string, readonly string[]>> = {
  [ANSWER_LANGUAGES.DE]: [..."äöüß"],
  [ANSWER_LANGUAGES.ES]: [..."áéíñóúü"],
  [ANSWER_LANGUAGES.FR]: [..."àâæçéèêëîïôœùûü"],
  [ANSWER_LANGUAGES.IT]: [..."àèéìòù"],
  [ANSWER_LANGUAGES.PT]: [..."áâãàçéêíóôõú"],
  [ANSWER_LANGUAGES.RU]: [..."абвгдеёжзийклмнопрстуфхцчшщъыьэюя"],
};

/** A longer row is a whole alphabet: it stays folded until the learner asks for it. */
export const MAX_OPEN_KEYS = 16;
