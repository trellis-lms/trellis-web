import { getLocale } from "next-intl/server";
import vietnamese from "@astryxdesign/core/locales/vi-VN.generated.js";
import chinese from "@astryxdesign/core/locales/zh-CN.generated.js";
const COMPONENT_MESSAGES = { vi: vietnamese, zh: chinese, en: {} };
export async function getLearningComponentMessages() {
  const locale = await getLocale();
  return { [locale]: COMPONENT_MESSAGES[locale] };
}
