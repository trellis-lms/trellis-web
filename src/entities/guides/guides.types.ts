import type { components } from "@/shared/api/generated/openapi";

type Schemas = components["schemas"];

export type GuidePreference = Schemas["GuidePreferenceView"];
export type GuidePreferences = Schemas["GuidePreferencesView"];
export type ApiGuideRole = GuidePreference["role"];
export type HiddenGuide = { role: ApiGuideRole; key: string };
