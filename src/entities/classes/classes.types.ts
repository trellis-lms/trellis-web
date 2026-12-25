import type { components } from "@/shared/api/generated/openapi";

type Schemas = components["schemas"];

export type ClassView = Schemas["ClassView"];
export type ClassListItem = Schemas["ClassListItemView"];
export type ClassPage = Schemas["ClassPage"];
export type ClassTotals = Schemas["ClassTotalsView"];
export type ClassRequest = Schemas["ClassRequest"];
export type ClassMember = Schemas["ClassMemberView"];
export type ClassMemberPage = Schemas["ClassMemberPage"];
export type ClassInvite = Schemas["ClassInviteView"];
export type ClassInvitePage = Schemas["ClassInvitePage"];
export type InviteStatus = ClassInvite["status"];
export type MyClassListItem = Schemas["MyClassListItemView"];
export type MyClass = Schemas["MyClassView"];
export type ClassmatePage = Schemas["MyClassmatePage"];

/** The teacher's list: one tab of their classes, optionally narrowed by a name search. */
export type ClassListParams = { archived: boolean; q?: string };
