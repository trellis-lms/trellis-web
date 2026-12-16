import type { components } from "@/shared/api/generated/openapi";

export type RoleGrant = components["schemas"]["RoleGrantView"];
export type RoleGrantPage = components["schemas"]["RoleGrantPage"];
export type RoleGrantRequest = components["schemas"]["RoleGrantRequest"];
export type GrantSubjectType = RoleGrantRequest["subjectType"];

/** What the grants of one account are read by; the cursor is managed by the infinite query. */
export type RoleGrantSubject = {
  subjectType: GrantSubjectType;
  subjectId: string;
};
