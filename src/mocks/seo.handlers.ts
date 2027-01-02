import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { SEO_ERROR_CODES, SEO_PATH, SEO_SETTINGS_PATH } from "@/entities/seo/seo.constants";
import type { SeoSettingsUpdate, SeoSettingsView } from "@/entities/seo/seo.types";
import { HTTP_METHODS, HTTP_STATUS } from "@/shared/constants/http";
import { guard } from "./guard";
import { json, problem, type MockRoute } from "./router";

const EMPTY_TEXT = { title: "", description: "" };

// In memory, like the backend's singleton row. Field validation is the backend's and is not copied here.
let state: SeoSettingsView = {
  googleSiteVerification: "",
  bingSiteVerification: "",
  extraMetaTags: [],
  indexingAllowed: true,
  locales: { vi: EMPTY_TEXT, en: EMPTY_TEXT, zh: EMPTY_TEXT },
  defaultShareImageUrl: "",
  version: 1,
  updatedAt: new Date().toISOString(),
};

export const seoRoutes: MockRoute[] = [
  {
    method: HTTP_METHODS.GET,
    pattern: SEO_PATH,
    handler: () => {
      const { version: _version, updatedAt: _updatedAt, updatedBy: _updatedBy, ...view } = state;
      return json(view);
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: SEO_SETTINGS_PATH,
    handler: ({ request, path }) => {
      const auth = guard(request, path, PERMISSIONS.SEO_MANAGE);
      return "error" in auth ? auth.error : json(state);
    },
  },
  {
    method: HTTP_METHODS.PUT,
    pattern: SEO_SETTINGS_PATH,
    handler: async ({ request, path }) => {
      const auth = guard(request, path, PERMISSIONS.SEO_MANAGE);
      if ("error" in auth) return auth.error;
      const { expectedVersion, ...body } = (await request.json()) as SeoSettingsUpdate;
      if (expectedVersion !== state.version) {
        return problem(path, HTTP_STATUS.CONFLICT, SEO_ERROR_CODES.CONFLICT, "SEO settings changed");
      }
      state = {
        ...body,
        version: state.version + 1,
        updatedAt: new Date().toISOString(),
        updatedBy: auth.user.displayName,
      };
      return json(state);
    },
  },
];
