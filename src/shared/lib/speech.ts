/*
 * Spoken words and sentences for the review session, read by the browser's own voice
 * (`window.speechSynthesis`). It is a stop-gap: the voices differ from device to device and some
 * browsers have none for a language. Audio made on the server will replace it later (owner decision,
 * 2026-12-21); callers go through this file so only it changes then.
 */

/** BCP 47 tags for the spoken languages a lesson can have. The browser picks its best voice for the tag. */
const SPEECH_LANGUAGES: Readonly<Record<string, string>> = {
  en: "en-US",
  es: "es-ES",
  vi: "vi-VN",
  zh: "zh-CN",
  "zh-TW": "zh-TW",
  fr: "fr-FR",
  de: "de-DE",
  pt: "pt-PT",
  it: "it-IT",
  ru: "ru-RU",
  ja: "ja-JP",
  ko: "ko-KR",
};
const SPEECH_RATE = 0.9;

export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

// Chinese voices differ by what they speak, not just by region: a Hong Kong one speaks Cantonese.
const CHINESE_REGIONS: Readonly<Record<string, RegExp>> = {
  "zh-CN": /^(zh|zh-(cn|sg|hans)(-.*)?)$/i,
  "zh-TW": /^zh-(tw|hant)(-(?!hk).*)?$/i,
};

const speechTag = (language: string) => SPEECH_LANGUAGES[language] ?? language;

function pickVoice(tag: string): SpeechSynthesisVoice | undefined {
  const base = tag.split("-")[0]?.toLowerCase() ?? tag;
  // Android writes "en_US".
  const tagOf = (voice: SpeechSynthesisVoice) => voice.lang.replace(/_/g, "-");
  const voices = window.speechSynthesis.getVoices().filter((voice) => {
    const lang = tagOf(voice);
    return CHINESE_REGIONS[tag]?.test(lang) ?? lang.split("-")[0]?.toLowerCase() === base;
  });
  // A voice stored on the device is ready at once; a network voice may stall before it starts.
  return (
    voices.find((voice) => tagOf(voice) === tag && voice.localService) ??
    voices.find((voice) => voice.localService) ??
    voices[0]
  );
}

/** Whether this browser has a voice that speaks the language; voices can arrive after the page. */
export function hasVoice(language: string): boolean {
  return isSpeechSupported() && pickVoice(speechTag(language)) !== undefined;
}

export function subscribeToVoices(onChange: () => void): () => void {
  if (!isSpeechSupported()) return () => undefined;
  window.speechSynthesis.addEventListener("voiceschanged", onChange);
  return () => window.speechSynthesis.removeEventListener("voiceschanged", onChange);
}

/**
 * Speaks `text`, replacing whatever is being said. Call it only from a press or a key: iOS refuses
 * speech that no user gesture started. `rate` is on top of the slightly slow reading pace. Returns false when the browser cannot speak.
 */
export function speak(text: string, language: string, { plays = 1, rate = 1 } = {}): boolean {
  if (!isSpeechSupported() || !text.trim()) return false;
  const tag = speechTag(language);
  const voice = pickVoice(tag);
  // Safari can drop an utterance queued straight after cancel(), so cancel only what is still playing.
  if (window.speechSynthesis.speaking || window.speechSynthesis.pending) window.speechSynthesis.cancel();
  for (let play = 0; play < plays; play += 1) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = tag;
    utterance.rate = SPEECH_RATE * rate;
    if (voice) utterance.voice = voice;
    window.speechSynthesis.speak(utterance);
  }
  return true;
}

export function stopSpeaking(): void {
  if (isSpeechSupported()) window.speechSynthesis.cancel();
}
