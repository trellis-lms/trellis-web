import { get } from "@/shared/api/http";
import type { CursorPage } from "@/shared/types/api.types";
import { OVERVIEW_API, OVERVIEW_PAGE_SIZE } from "./overview.constants";
import type { OverviewRelationship, OverviewState, Overview, RelationshipFilter } from "./overview.types";

/** Deliberately mock-only: no production endpoint is implied before the GraphQL contract exists. */
export const overviewApi = {
  overview: (state: OverviewState, signal?: AbortSignal) =>
    get<Overview>(OVERVIEW_API.OVERVIEW, { params: { state }, signal }),
  relationships: (
    relationship: RelationshipFilter,
    state: OverviewState,
    after?: string,
    signal?: AbortSignal,
  ) =>
    get<CursorPage<OverviewRelationship>>(OVERVIEW_API.RELATIONSHIPS, {
      params: { relationship, state, after, first: OVERVIEW_PAGE_SIZE },
      signal,
    }),
};
