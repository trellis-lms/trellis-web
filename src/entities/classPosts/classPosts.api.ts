import { del, get, post, put } from "@/shared/api/http";
import { HTTP_HEADERS } from "@/shared/constants/http";
import { CLASS_POSTS_API as API, POST_PAGE_SIZE } from "./classPosts.constants";
import type {
  ClassPostDto,
  ClassPostPageDto,
  CreateClassPostsBody,
  EditClassPostBody,
  MyClassPostDto,
  MyClassPostPageDto,
} from "./classPosts.types";

/** A post's version is its strong ETag. */
const at = (id: string, version: number) => ({
  pathParams: { id },
  headers: { [HTTP_HEADERS.IF_MATCH]: `"${version}"` },
});
const page = (id: string, after: string | undefined, signal?: AbortSignal) => ({
  pathParams: { id },
  params: { first: POST_PAGE_SIZE, after },
  signal,
});

export const classPostsApi = {
  ofClass: (classId: string, after: string | undefined, signal?: AbortSignal) =>
    get<ClassPostPageDto>(API.OF_CLASS, page(classId, after, signal)),
  create: (body: CreateClassPostsBody, key: string) =>
    post<ClassPostDto[]>(API.POSTS, body, { headers: { [HTTP_HEADERS.IDEMPOTENCY_KEY]: key } }),
  edit: (id: string, version: number, body: EditClassPostBody) =>
    put<ClassPostDto>(API.POST, body, at(id, version)),
  publish: (id: string, version: number) => post<ClassPostDto>(API.PUBLICATION, undefined, at(id, version)),
  pin: (id: string, version: number) => put<ClassPostDto>(API.PIN, undefined, at(id, version)),
  unpin: (id: string, version: number) => del<ClassPostDto>(API.PIN, at(id, version)),
  remove: (id: string, version: number) => del<undefined>(API.POST, at(id, version)),

  mineOfClass: (classId: string, after: string | undefined, signal?: AbortSignal) =>
    get<MyClassPostPageDto>(API.MINE_OF_CLASS, page(classId, after, signal)),
  mine: (id: string, signal?: AbortSignal) => get<MyClassPostDto>(API.MINE, { pathParams: { id }, signal }),
};
