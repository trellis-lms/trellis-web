import { CONTENT_LANGUAGES } from "@/entities/learning/videoStudy/videoStudy.constants";
import { isBrowserTranslationSupported } from "./browserTranslator";
import { MACHINE_TRANSLATION_TARGETS, machineTranslationId } from "./translation.constants";

export type MachineTranslationOption = { value: string; label: string; description: string };

/**
 * The on-device translation choices for a study language, for any translation selector. Empty
 * when the browser has no Translator API or the language is unknown. Render only on the client:
 * the server never has the API, so an SSR render would disagree with the browser's.
 */
export function machineTranslationOptions(
  source: string,
  locale: string,
  descriptions: { onDevice: string; saved: string },
  /** Languages saved on the backend: offered in every browser, translator or not. */
  storedTargets: readonly string[] = [],
): MachineTranslationOption[] {
  if (source === CONTENT_LANGUAGES.UNKNOWN) return [];
  const onDevice: readonly string[] = isBrowserTranslationSupported() ? MACHINE_TRANSLATION_TARGETS : [];
  const targets = [...new Set([...storedTargets, ...onDevice])].filter((target) => target !== source);
  const names = new Intl.DisplayNames([locale], { type: "language" });
  return targets.map((target) => ({
    value: machineTranslationId(target),
    label: names.of(target) ?? target,
    description: storedTargets.includes(target) ? descriptions.saved : descriptions.onDevice,
  }));
}
