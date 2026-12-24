import type { components, operations } from "@/shared/api/generated/openapi";

type Schemas = components["schemas"];

export type GradebookRowDto = Schemas["GradebookRowView"];
export type GradebookPageDto = Schemas["GradebookPage"];
export type GradebookFiguresDto = Schemas["GradebookFiguresView"];
export type GradebookExportDto = Schemas["GradebookExportView"];

/** The list, the figures and the export take the same conditions. */
export type GradebookQuery = Omit<
  NonNullable<operations["listGradebook"]["parameters"]["query"]>,
  "first" | "after"
>;
