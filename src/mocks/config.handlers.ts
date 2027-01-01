import { HTTP_METHODS } from "@/shared/constants/http";
import type { FeatureFlags } from "@/shared/lib/featureFlags";
import { APP_CONFIG_PATH } from "@/entities/appConfig/appConfig.constants";
import { DEFAULT_TRANSLATION_ROUTING } from "@/entities/appConfig/appConfig.constants";
import type { AppConfig } from "@/entities/appConfig/appConfig.types";
import { json, type MockRoute } from "./router";

/** Flip these to try both branches of a flag or auth method locally. */
export const MOCK_APP_CONFIG: AppConfig = {
  translation: DEFAULT_TRANSLATION_ROUTING,
  featureFlags: {
    notificationSearch: true,
    classes: true,
    exams: true,
    myLearning: true,
    guestExamLinks: true,
    videoTranscripts: true,
  } satisfies FeatureFlags,
  authMethods: {
    password: true,
    google: false,
  },
  mailAvailable: true,
};

export const configRoutes: MockRoute[] = [
  { method: HTTP_METHODS.GET, pattern: APP_CONFIG_PATH, handler: () => json(MOCK_APP_CONFIG) },
];
