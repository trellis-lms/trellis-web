import { get } from "@/shared/api/http";
import { DEFAULT_FEATURE_FLAGS, writeCachedFlags } from "@/shared/lib/featureFlags";
import { writeCachedAuthMethods } from "./appConfig.cache";
import { APP_CONFIG_PATH } from "./appConfig.constants";
import type { AppConfig } from "./appConfig.types";

export async function fetchAppConfig(signal?: AbortSignal) {
  const config = await get<AppConfig>(APP_CONFIG_PATH, { signal, anonymous: true });
  const featureFlags = { ...DEFAULT_FEATURE_FLAGS, ...config.featureFlags };
  writeCachedFlags(featureFlags);
  writeCachedAuthMethods(config.authMethods);
  return {
    featureFlags,
    authMethods: config.authMethods,
    mailAvailable: config.mailAvailable,
    translation: config.translation,
  };
}
