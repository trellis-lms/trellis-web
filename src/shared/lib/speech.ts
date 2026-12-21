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
  ja: "ja-JP",
  ko: "ko-KR",
};
const SPEECH_RATE = 0.9;

export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

function pickVoice(tag: string): SpeechSynthesisVoice | undefined {
  const base = tag.split("-")[0] ?? tag;
  const voices = window.speechSynthesis.getVoices().filter((voice) => voice.lang.startsWith(base));
  // A voice stored on the device is ready at once; a network voice may stall before it starts.
  return (
    voices.find((voice) => voice.lang === tag && voice.localService) ??
    voices.find((v) => v.localService) ??
    voices[0]
  );
}

/**
 * Speaks `text`, replacing whatever is being said. Call it only from a press or a key: iOS refuses
 * speech that no user gesture started. `rate` is on top of the slightly slow reading pace. Returns false when the browser cannot speak.
 */
export function speak(text: string, language: string, { plays = 1, rate = 1 } = {}): boolean {
  if (!isSpeechSupported() || !text.trim()) return false;
  const tag = SPEECH_LANGUAGES[language] ?? language;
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
