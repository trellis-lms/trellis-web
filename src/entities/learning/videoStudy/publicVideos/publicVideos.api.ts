import { get, post, put } from "@/shared/api/http";
import type { components, operations } from "@/shared/api/generated/openapi";
import { PUBLIC_VIDEO_PATHS } from "./publicVideos.constants";

export type PublicVideo = components["schemas"]["PublicVideoView"];
export type PublicVideoPage = components["schemas"]["PublicVideoPageView"];
export type PublicVideoFacets = components["schemas"]["PublicVideoFacetsView"];
export type PublicVideoSections = components["schemas"]["PublicVideoSectionsView"];
export type PublicVideoSection = components["schemas"]["PublicVideoSectionView"];
export type PublicVideoTopic = PublicVideoSection["topic"];
export type FacetCount = components["schemas"]["FacetCountView"];
export type HiddenVideo = components["schemas"]["HiddenVideoView"];
export type HiddenVideoPage = components["schemas"]["HiddenVideoPageView"];
export type VisibilityBody = components["schemas"]["SetVideoVisibilityRequest"];
export type VideoVisibility = components["schemas"]["VideoVisibilityView"];
export type VideoSorting = components["schemas"]["VideoSortingView"];
export type VideoSortingList = components["schemas"]["VideoSortingListView"];
export type VideoReviewPage = components["schemas"]["VideoReviewPageView"];
export type VideoGroupsBody = components["schemas"]["ChooseVideoGroupsRequest"];
export type PublicVideoParams = NonNullable<operations["listPublicVideos"]["parameters"]["query"]>;

export const publicVideosApi = {
  list: (query: PublicVideoParams, signal?: AbortSignal) =>
    get<PublicVideoPage>(PUBLIC_VIDEO_PATHS.LIST, { params: query, signal }),
  sections: (sort: PublicVideoParams["sort"], size: number, signal?: AbortSignal) =>
    get<PublicVideoSections>(PUBLIC_VIDEO_PATHS.SECTIONS, { params: { sort, size }, signal }),
  hidden: (page: number, size: number, signal?: AbortSignal) =>
    get<HiddenVideoPage>(PUBLIC_VIDEO_PATHS.HIDDEN, { params: { page, size }, signal }),
  setVisibility: (videoId: string, body: VisibilityBody) =>
    put<VideoVisibility>(PUBLIC_VIDEO_PATHS.VISIBILITY, body, { pathParams: { videoId } }),
  toReview: (page: number, size: number, signal?: AbortSignal) =>
    get<VideoReviewPage>(PUBLIC_VIDEO_PATHS.TO_REVIEW, { params: { page, size }, signal }),
  sorting: (videoIds: string[], signal?: AbortSignal) =>
    get<VideoSortingList>(PUBLIC_VIDEO_PATHS.SORTING, { params: { videoIds }, signal }),
  chooseGroups: (videoId: string, body: VideoGroupsBody) =>
    put<unknown>(PUBLIC_VIDEO_PATHS.GROUPS, body, { pathParams: { videoId } }),
  sortAgain: (videoId: string) =>
    post<unknown>(PUBLIC_VIDEO_PATHS.SORT_AGAIN, undefined, { pathParams: { videoId } }),
};
