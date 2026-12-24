import type { components } from "@/shared/api/generated/openapi";

type Schemas = components["schemas"];

export type MediaUploadRequest = Schemas["MediaUploadRequest"];
export type MediaUpload = Schemas["MediaUploadView"];
export type MediaView = Schemas["MediaView"];
export type MediaUrl = Schemas["MediaUrlView"];
