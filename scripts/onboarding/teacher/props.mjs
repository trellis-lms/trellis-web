/** The teacher film's input: the recorded steps plus the words, which are the app's own messages. */
import { readFileSync } from "node:fs";
import { GROUPS } from "./groups.js";

const MESSAGES = new URL("../../../src/i18n/messages/en/onboarding.json", import.meta.url);

export function teacherProps(recorded) {
  const { title, captions } = JSON.parse(readFileSync(MESSAGES, "utf8")).video.teacher;
  return { ...recorded, captions, groups: GROUPS, closing: title.replace(/<\/?em>/g, "") };
}
