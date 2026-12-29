import { getLocale } from "next-intl/server";
import vietnamese from "@astryxdesign/core/locales/vi-VN.generated.js";
import chinese from "@astryxdesign/core/locales/zh-CN.generated.js";
import vietnameseMissing from "./componentMessages/vi.json";
import chineseMissing from "./componentMessages/zh.json";

/**
 * The design system's own words ("Required", "Clear", "Loading"). Its vi and zh catalogs cover only
 * part of them and the rest would show in English, so `componentMessages/` fills the ones the
 * components used here can show. A test lists what is missing when a new component brings a word.
 */
const COMPONENT_MESSAGES = {
  vi: { ...vietnamese, ...vietnameseMissing },
  zh: { ...chinese, ...chineseMissing },
  en: {},
};

/** Read on the server so only the reader's language is sent. */
export async function getComponentMessages() {
  const locale = (await getLocale()) as keyof typeof COMPONENT_MESSAGES;
  return { [locale]: COMPONENT_MESSAGES[locale] };
}
