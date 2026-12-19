import { INSTRUCTOR_SCOPES } from "../model/instructor.constants";
export const INTEGRATION_ACTIONS = { IMPORT: "importQuestions", TOOL: "linkTool" } as const;
export const IMPORT_SAMPLES = {
  VALID: "valid",
  MAPPING: "missingMapping",
  UNSUPPORTED: "unsupported",
} as const;
export const APPROVED_TOOLS = [
  {
    id: "language-lab",
    name: "Language Lab · approved sample",
    scope: INSTRUCTOR_SCOPES.PERSONAL,
    origin: "https://language-lab.example.test",
    deployment: "sample-approved",
  },
] as const;
export const INTEGRATION_ERRORS = { IMPORT: "importInvalid", TOOL: "toolUnavailable" } as const;
