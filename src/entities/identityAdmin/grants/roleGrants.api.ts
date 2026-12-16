import { del, get, post } from "@/shared/api/http";
import { HTTP_HEADERS } from "@/shared/constants/http";
import { CURSOR_QUERY } from "@/shared/constants/pagination";
import { ROLE_GRANTS_API } from "./roleGrants.constants";
import type { RoleGrant, RoleGrantPage, RoleGrantRequest, RoleGrantSubject } from "./roleGrants.types";

export const roleGrantsApi = {
  list: (subject: RoleGrantSubject, first: number, after: string | undefined, signal?: AbortSignal) =>
    get<RoleGrantPage>(ROLE_GRANTS_API.LIST, {
      params: { ...subject, [CURSOR_QUERY.FIRST]: first, [CURSOR_QUERY.AFTER]: after },
      signal,
    }),

  grant: (body: RoleGrantRequest, key: string) =>
    post<RoleGrant>(ROLE_GRANTS_API.LIST, body, { headers: { [HTTP_HEADERS.IDEMPOTENCY_KEY]: key } }),

  // The contract takes neither a body nor an `Idempotency-Key` here: deleting twice answers 404, never twice the effect.
  revoke: (grantId: number) => del<undefined>(ROLE_GRANTS_API.ITEM, { pathParams: { grantId } }),
};
