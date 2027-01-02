import { afterEach, describe, expect, it, vi } from "vitest";
import { hasVoice } from "../speech";

/** A browser with exactly these voices. */
function browserWith(...tags: string[]) {
  const speechSynthesis = { getVoices: () => tags.map((lang) => ({ lang, localService: true })) };
  vi.stubGlobal("window", { speechSynthesis, SpeechSynthesisUtterance: vi.fn() });
  vi.stubGlobal("speechSynthesis", speechSynthesis);
}

afterEach(() => vi.unstubAllGlobals());

describe("hasVoice", () => {
  it.each([
    ["en", "en-US"],
    ["zh-CN", "zh-CN"],
    ["zh", "zh_CN"],
    ["zh-TW", "zh-TW"],
    ["ko", "ko-KR"],
    ["ja", "ja_JP"],
    ["fr", "fr-CA"],
    ["de", "de-DE"],
    ["es", "es-MX"],
    ["pt", "pt-BR"],
    ["it", "it-IT"],
    ["ru", "ru-RU"],
    ["vi", "vi-VN"],
  ])("reads %s with a %s voice", (language, voice) => {
    browserWith(voice);
    expect(hasVoice(language)).toBe(true);
  });

  it("finds none where only other languages are installed", () => {
    browserWith("en-US", "ja-JP");
    expect(hasVoice("ko")).toBe(false);
  });

  it("does not read Mandarin with a Cantonese voice, nor Traditional with a mainland one", () => {
    browserWith("zh-HK");
    expect(hasVoice("zh-CN")).toBe(false);
    expect(hasVoice("zh-TW")).toBe(false);
    browserWith("zh-CN");
    expect(hasVoice("zh-TW")).toBe(false);
  });
});
