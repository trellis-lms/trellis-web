import { CONTENT_LANGUAGES } from "@/entities/learning/videoStudy/videoStudy.constants";
import { TRANSLATION_SOURCES, type TranslationSource } from "../shared/studyCapabilities";
import { MACHINE_TRANSLATION_TARGETS, machineTranslationId } from "./translation.constants";

export type MachineTranslationOption = { value: string; label: string; description: string };

/**
 * The machine translation choices for a study language, for any translation selector: on the device
 * where the browser has a Translator API (Chrome desktop), on the server elsewhere for a backend
 * transcript, and every saved one. Empty when the language is unknown.
 */
export function machineTranslationOptions(
  source: string,
  locale: string,
  descriptions: { onDevice: string; saved: string; server: string },
  /** Languages saved on the backend: offered in every browser, translator or not. */
  storedTargets: readonly string[],
  /** Where this browser translates, from `useStudyCapabilities`. */
  translation: TranslationSource,
  /** The transcript is the backend's, so the server can translate it when the browser cannot. */
  canTranslateOnServer: boolean,
): MachineTranslationOption[] {
  if (source === CONTENT_LANGUAGES.UNKNOWN) return [];
  const onDevice = translation === TRANSLATION_SOURCES.ON_DEVICE;
  const translatable: readonly string[] = onDevice || canTranslateOnServer ? MACHINE_TRANSLATION_TARGETS : [];
  const targets = [...new Set([...storedTargets, ...translatable])].filter((target) => target !== source);
  const names = new Intl.DisplayNames([locale], { type: "language" });
  return targets.map((target) => ({
    value: machineTranslationId(target),
    label: names.of(target) ?? target,
    description: storedTargets.includes(target)
      ? descriptions.saved
      : onDevice
        ? descriptions.onDevice
        : descriptions.server,
  }));
}
