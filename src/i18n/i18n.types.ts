import type calendar from "./messages/en/calendar.json";
import type examBuilder from "./messages/en/examBuilder.json";
import type shell from "./messages/en/shell.json";
import type overview from "./messages/en/overview.json";
import type classroom from "./messages/en/classroom.json";
import type practiceModes from "./messages/en/practiceModes.json";
import type workbooks from "./messages/en/workbooks.json";
import type learnerPrivacy from "./messages/en/learnerPrivacy.json";
import type learnerVoice from "./messages/en/learnerVoice.json";
import type learnerTutor from "./messages/en/learnerTutor.json";
import type learnerJourney from "./messages/en/learnerJourney.json";
import type richText from "./messages/en/richText.json";
import type learnerReview from "./messages/en/learnerReview.json";
import type learnerLibrary from "./messages/en/learnerLibrary.json";
import type { MessageKeys, NestedKeyOf } from "next-intl";
import type account from "./messages/en/account.json";
import type admin from "./messages/en/admin.json";
import type adminAccess from "./messages/en/adminAccess.json";
import type adminAi from "./messages/en/adminAi.json";
import type learnerPractice from "./messages/en/learnerPractice.json";
import type learnerRounds from "./messages/en/learnerRounds.json";
import type learnerClasses from "./messages/en/learnerClasses.json";
import type personalPrep from "./messages/en/personalPrep.json";
import type studyPacks from "./messages/en/studyPacks.json";
import type importFirst from "./messages/en/importFirst.json";
import type teaching from "./messages/en/teaching.json";
import type instructor from "./messages/en/instructor.json";
import type adminContent from "./messages/en/adminContent.json";
import type messaging from "./messages/en/messaging.json";
import type auth from "./messages/en/auth.json";
import type learning from "./messages/en/learning.json";
import type marketing from "./messages/en/marketing.json";
import type preview from "./messages/en/preview.json";
import type videoStudy from "./messages/en/videoStudy.json";
import type common from "./messages/en/common.json";
import type home from "./messages/en/home.json";
import type errors from "./messages/en/errors.json";
import type notification from "./messages/en/notification.json";
import type { Locale } from "./routing";

/** English is the reference shape; the parity script holds vi and zh to it. */
export type AppMessages = {
  calendar: typeof calendar;
  examBuilder: typeof examBuilder;
  shell: typeof shell;
  common: typeof common;
  errors: typeof errors;
  auth: typeof auth;
  account: typeof account;
  admin: typeof admin;
  adminAccess: typeof adminAccess;
  adminAi: typeof adminAi;
  adminContent: typeof adminContent;
  instructor: typeof instructor;
  teaching: typeof teaching;
  studyPacks: typeof studyPacks;
  personalPrep: typeof personalPrep;
  workbooks: typeof workbooks;
  classroom: typeof classroom;
  practiceModes: typeof practiceModes;
  importFirst: typeof importFirst;
  richText: typeof richText;
  learnerTutor: typeof learnerTutor;
  learnerVoice: typeof learnerVoice;
  learnerPrivacy: typeof learnerPrivacy;
  learnerJourney: typeof learnerJourney;
  learnerPractice: typeof learnerPractice;
  learnerRounds: typeof learnerRounds;
  learnerClasses: typeof learnerClasses;
  learnerLibrary: typeof learnerLibrary;
  learnerReview: typeof learnerReview;
  messaging: typeof messaging;
  notification: typeof notification;
  learning: typeof learning;
  home: typeof home;
  overview: typeof overview;
  marketing: typeof marketing;
  videoStudy: typeof videoStudy;
  preview: typeof preview;
};

/** Any full message key, `namespace.path.to.key`. Used where a key is chosen as data (error maps). */
export type MessageKey = MessageKeys<AppMessages, NestedKeyOf<AppMessages>>;

declare module "next-intl" {
  // Module augmentation needs an interface; this is what makes `t("...")` keys type-checked.
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
  interface AppConfig {
    Locale: Locale;
    Messages: AppMessages;
  }
}
