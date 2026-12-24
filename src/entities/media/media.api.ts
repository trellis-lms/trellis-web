import { get, post, putPresigned } from "@/shared/api/http";
import { MEDIA_API as API } from "./media.constants";
import type { MediaUpload, MediaUploadRequest, MediaUrl, MediaView } from "./media.types";

export const mediaApi = {
  requestUpload: (body: MediaUploadRequest) => post<MediaUpload>(API.UPLOADS, body),
  /** The bytes go straight to storage through the presigned PUT, never through the app. */
  sendBytes: (upload: MediaUpload, bytes: Blob) => putPresigned(upload.uploadUrl, bytes, upload.headers),
  complete: (id: string) => post<MediaView>(API.COMPLETE, undefined, { pathParams: { id } }),
  url: (id: string, signal?: AbortSignal) => get<MediaUrl>(API.URL, { pathParams: { id }, signal }),
};
