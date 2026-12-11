import type { INTEGRATION_ACTIONS, IMPORT_SAMPLES, INTEGRATION_ERRORS } from "./integration.constants";
export type IntegrationError = (typeof INTEGRATION_ERRORS)[keyof typeof INTEGRATION_ERRORS];
export type ToolLink = { courseSlug: string; lessonId: string; draftId: string; toolId: string };
export type IntegrationCommand = {
  kind: (typeof INTEGRATION_ACTIONS)[keyof typeof INTEGRATION_ACTIONS];
  courseSlug: string;
  lessonId: string;
  toolId: string;
  sample: (typeof IMPORT_SAMPLES)[keyof typeof IMPORT_SAMPLES];
  expectedRevision: number;
  confirmed: boolean;
  reason: string;
};
