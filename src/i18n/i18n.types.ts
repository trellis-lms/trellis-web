import type onboarding from "./messages/en/onboarding.json";
import type examBuilder from "./messages/en/examBuilder.json";
import type shell from "./messages/en/shell.json";
import type workbooks from "./messages/en/workbooks.json";
import type richText from "./messages/en/richText.json";
import type learnerReview from "./messages/en/learnerReview.json";
import type selfStudy from "./messages/en/selfStudy.json";
import type mistakes from "./messages/en/mistakes.json";
import type { MessageKeys, NestedKeyOf } from "next-intl";
import type account from "./messages/en/account.json";
import type admin from "./messages/en/admin.json";
import type adminAccess from "./messages/en/adminAccess.json";
import type adminAi from "./messages/en/adminAi.json";
import type gradebook from "./messages/en/gradebook.json";
import type learnerRounds from "./messages/en/learnerRounds.json";
import type classPosts from "./messages/en/classPosts.json";
import type liveChallenge from "./messages/en/liveChallenge.json";
import type learnerClasses from "./messages/en/learnerClasses.json";
import type examRounds from "./messages/en/examRounds.json";
import type videoLessons from "./messages/en/videoLessons.json";
import type importFirst from "./messages/en/importFirst.json";
import type examLink from "./messages/en/examLink.json";
import type teaching from "./messages/en/teaching.json";
import type instructor from "./messages/en/instructor.json";
import type adminCaptions from "./messages/en/adminCaptions.json";
import type adminTranslation from "./messages/en/adminTranslation.json";
import type publicVideos from "./messages/en/publicVideos.json";
import type examSharing from "./messages/en/examSharing.json";
import type feedback from "./messages/en/feedback.json";
import type adminEmail from "./messages/en/adminEmail.json";
import type legal from "./messages/en/legal.json";
import type adminContent from "./messages/en/adminContent.json";
import type messaging from "./messages/en/messaging.json";
import type auth from "./messages/en/auth.json";
import type learning from "./messages/en/learning.json";
import type marketing from "./messages/en/marketing.json";
import type videoStudy from "./messages/en/videoStudy.json";
import type videoPractice from "./messages/en/videoPractice.json";
import type common from "./messages/en/common.json";
import type home from "./messages/en/home.json";
import type errors from "./messages/en/errors.json";
import type notification from "./messages/en/notification.json";
import type { Locale } from "./routing";

/** English is the reference shape; the parity script holds vi and zh to it. */
export type AppMessages = {
  onboarding: typeof onboarding;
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
  adminCaptions: typeof adminCaptions;
  adminTranslation: typeof adminTranslation;
  publicVideos: typeof publicVideos;
  examSharing: typeof examSharing;
  feedback: typeof feedback;
  adminEmail: typeof adminEmail;
  legal: typeof legal;
  instructor: typeof instructor;
  teaching: typeof teaching;
  workbooks: typeof workbooks;
  importFirst: typeof importFirst;
  examLink: typeof examLink;
  richText: typeof richText;
  gradebook: typeof gradebook;
  learnerRounds: typeof learnerRounds;
  classPosts: typeof classPosts;
  learnerClasses: typeof learnerClasses;
  liveChallenge: typeof liveChallenge;
  examRounds: typeof examRounds;
  videoLessons: typeof videoLessons;
  learnerReview: typeof learnerReview;
  selfStudy: typeof selfStudy;
  mistakes: typeof mistakes;
  messaging: typeof messaging;
  notification: typeof notification;
  learning: typeof learning;
  home: typeof home;
  marketing: typeof marketing;
  videoStudy: typeof videoStudy;
  videoPractice: typeof videoPractice;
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
