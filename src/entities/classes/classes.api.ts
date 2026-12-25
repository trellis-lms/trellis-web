import { del, get, post, put } from "@/shared/api/http";
import { HTTP_HEADERS } from "@/shared/constants/http";
import { CLASSES_API as API } from "./classes.constants";
import type {
  ClassInvite,
  ClassInvitePage,
  ClassListParams,
  ClassMemberPage,
  ClassPage,
  ClassRequest,
  ClassView,
  ClassmatePage,
  MyClass,
  MyClassListItem,
} from "./classes.types";

/** A class's version is its strong ETag. */
const ifMatch = (version: number) => ({ [HTTP_HEADERS.IF_MATCH]: `"${version}"` });
const idempotency = (key: string) => ({ [HTTP_HEADERS.IDEMPOTENCY_KEY]: key });

export const classesApi = {
  classes: (params: ClassListParams, first: number, after: string | undefined, signal?: AbortSignal) =>
    get<ClassPage>(API.CLASSES, { params: { ...params, first, after }, signal }),
  teachingClass: (id: string, signal?: AbortSignal) =>
    get<ClassView>(API.CLASS, { pathParams: { id }, signal }),
  createClass: (body: ClassRequest, key: string) =>
    post<ClassView>(API.CLASSES, body, { headers: idempotency(key) }),
  editClass: (id: string, version: number, body: ClassRequest) =>
    put<ClassView>(API.CLASS, body, { pathParams: { id }, headers: ifMatch(version) }),
  archiveClass: (id: string, version: number) =>
    post<ClassView>(API.ARCHIVE, undefined, { pathParams: { id }, headers: ifMatch(version) }),
  restoreClass: (id: string, version: number) =>
    post<ClassView>(API.RESTORE, undefined, { pathParams: { id }, headers: ifMatch(version) }),

  members: (
    id: string,
    includeRemoved: boolean,
    first: number,
    after: string | undefined,
    signal?: AbortSignal,
  ) =>
    get<ClassMemberPage>(API.MEMBERS, {
      pathParams: { id },
      params: { includeRemoved, first, after },
      signal,
    }),
  removeMember: (id: string, studentId: string) =>
    del<undefined>(API.MEMBER, { pathParams: { id, studentId } }),

  invites: (id: string, first: number, after: string | undefined, signal?: AbortSignal) =>
    get<ClassInvitePage>(API.INVITES, { pathParams: { id }, params: { first, after }, signal }),
  createInvite: (id: string, key: string) =>
    post<ClassInvite>(API.INVITES, undefined, { pathParams: { id }, headers: idempotency(key) }),
  revokeInvite: (id: string, inviteId: string) =>
    del<ClassInvite>(API.INVITE, { pathParams: { id, inviteId } }),

  accept: (code: string) => post<MyClassListItem>(API.ACCEPT, { code }),
  myClasses: (signal?: AbortSignal) => get<MyClassListItem[]>(API.MY_CLASSES, { signal }),
  myClass: (id: string, signal?: AbortSignal) => get<MyClass>(API.MY_CLASS, { pathParams: { id }, signal }),
  myClassmates: (id: string, q: string, first: number, after: string | undefined, signal?: AbortSignal) =>
    get<ClassmatePage>(API.MY_CLASSMATES, {
      pathParams: { id },
      params: { q: q || undefined, first, after },
      signal,
    }),
};
