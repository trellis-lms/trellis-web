import {
  OVERVIEW_API,
  OVERVIEW_ERRORS,
  OVERVIEW_PAGE_SIZE,
  OVERVIEW_RELATIONSHIPS,
  OVERVIEW_STATES,
} from "@/entities/overview/overview.constants";
import { EMPTY_OVERVIEW, overviewFixture } from "@/entities/overview/overview.fixtures";
import { HTTP_METHODS, HTTP_STATUS } from "@/shared/constants/http";
import { guard } from "./guard";
import { json, problem, type MockContext, type MockRoute } from "./router";

function failure({ query, path }: MockContext): Response | undefined {
  if (query.get("state") === OVERVIEW_STATES.ERROR)
    return problem(
      path,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      OVERVIEW_ERRORS.UNAVAILABLE,
      "The overview could not be loaded.",
    );
  if (query.get("state") === OVERVIEW_STATES.NOT_FOUND)
    return problem(path, HTTP_STATUS.NOT_FOUND, OVERVIEW_ERRORS.NOT_FOUND, "Overview not found.");
}
export const overviewRoutes: MockRoute[] = [
  {
    method: HTTP_METHODS.GET,
    pattern: OVERVIEW_API.OVERVIEW,
    handler: (context) => {
      const auth = guard(context.request, context.path);
      if ("error" in auth) return auth.error;
      return (
        failure(context) ??
        json(
          context.query.get("state") === OVERVIEW_STATES.EMPTY
            ? EMPTY_OVERVIEW
            : overviewFixture(auth.user.id).overview,
        )
      );
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: OVERVIEW_API.RELATIONSHIPS,
    handler: (context) => {
      const auth = guard(context.request, context.path);
      if ("error" in auth) return auth.error;
      const error = failure(context);
      if (error) return error;
      const filter = context.query.get("relationship") ?? OVERVIEW_RELATIONSHIPS.ALL;
      const rows =
        context.query.get("state") === OVERVIEW_STATES.EMPTY
          ? []
          : overviewFixture(auth.user.id).relationships.filter(
              (row) => filter === OVERVIEW_RELATIONSHIPS.ALL || row.relationship === filter,
            );
      const after = context.query.get("after");
      const cursorIndex = after ? rows.findIndex((row) => row.id === after) : -1;
      // An unknown cursor must fail: restarting at page one would loop "load more" forever.
      if (after && cursorIndex < 0)
        return problem(
          context.path,
          HTTP_STATUS.BAD_REQUEST,
          OVERVIEW_ERRORS.INVALID_CURSOR,
          "The page cursor is not valid.",
        );
      const first = Number(context.query.get("first")) || OVERVIEW_PAGE_SIZE;
      const start = cursorIndex + 1;
      const items = rows.slice(start, start + first);
      const hasNext = start + items.length < rows.length;
      return json({ items, hasNext, nextCursor: hasNext ? items.at(-1)?.id : undefined });
    },
  },
];
