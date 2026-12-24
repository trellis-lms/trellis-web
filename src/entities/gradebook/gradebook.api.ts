import { get, post } from "@/shared/api/http";
import { GRADEBOOK_API as API } from "./gradebook.constants";
import type {
  GradebookExportDto,
  GradebookFiguresDto,
  GradebookPageDto,
  GradebookQuery,
} from "./gradebook.types";

export const gradebookApi = {
  rows: (query: GradebookQuery, first: number, after: string | undefined, signal?: AbortSignal) =>
    get<GradebookPageDto>(API.ROWS, { params: { ...query, first, after }, signal }),
  figures: (query: GradebookQuery, signal?: AbortSignal) =>
    get<GradebookFiguresDto>(API.FIGURES, { params: query, signal }),
  /** Every matching row for the file; the server writes down who took it. */
  export: (query: GradebookQuery) => post<GradebookExportDto>(API.EXPORTS, query),
};
