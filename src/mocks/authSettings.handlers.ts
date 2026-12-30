import { AUTH_ERRORS, PERMISSIONS } from "@/entities/auth/auth.constants";
import {
  AUTH_METHOD_SETTINGS_PATH,
  AUTH_SETTINGS_ERRORS,
} from "@/entities/authSettings/authSettings.constants";
import type { AuthMethodSettings, AuthMethodSettingsUpdate } from "@/entities/authSettings/authSettings.api";
import { HTTP_METHODS, HTTP_STATUS, PROBLEM_TYPES } from "@/shared/constants/http";
import { MOCK_APP_CONFIG } from "./config.handlers";
import { guard } from "./guard";
import { json, problem, type MockRoute } from "./router";

const VALIDATION_FAILED = "VALIDATION_FAILED";
const MOCK_ACTOR = "mock-admin";
const MOCK_ACTOR_NAME = "Sample Administrator";
/** The mock has no identity provider, so Google can never be switched on here. */
const MOCK_GOOGLE_CONFIGURED = false;

let revision = 1;
let selfTeaching = true;
let updatedAt = new Date().toISOString();
let updatedBy = "system";
const history: AuthMethodSettings["history"] = [
  {
    revision,
    password: true,
    google: false,
    selfTeaching: true,
    reason: "Initial platform default",
    changedBy: "system",
    changedAt: updatedAt,
  },
];

function view(): AuthMethodSettings {
  return {
    authMethods: MOCK_APP_CONFIG.authMethods,
    googleConfigured: MOCK_GOOGLE_CONFIGURED,
    selfTeaching,
    history: [...history].reverse(),
    revision,
    updatedAt,
    updatedBy,
  };
}

function isUpdate(value: unknown): value is AuthMethodSettingsUpdate {
  if (typeof value !== "object" || value === null) return false;
  return (
    typeof Reflect.get(value, "password") === "boolean" &&
    typeof Reflect.get(value, "google") === "boolean" &&
    typeof Reflect.get(value, "expectedRevision") === "number" &&
    typeof Reflect.get(value, "reason") === "string"
  );
}

export const authSettingsRoutes: MockRoute[] = [
  {
    method: HTTP_METHODS.GET,
    pattern: AUTH_METHOD_SETTINGS_PATH,
    handler: ({ request, path }) => {
      const auth = guard(request, path, PERMISSIONS.SETTINGS_READ);
      return "error" in auth ? auth.error : json(view());
    },
  },
  {
    method: HTTP_METHODS.PUT,
    pattern: AUTH_METHOD_SETTINGS_PATH,
    handler: async ({ request, path }) => {
      const auth = guard(request, path, PERMISSIONS.SETTINGS_WRITE);
      if ("error" in auth) return auth.error;
      const body: unknown = await request.json();
      if (!isUpdate(body) || body.reason.trim().length === 0) {
        return problem(
          path,
          HTTP_STATUS.UNPROCESSABLE_ENTITY,
          VALIDATION_FAILED,
          "A reason is required.",
          PROBLEM_TYPES.VALIDATION,
        );
      }
      if (!body.password && !body.google) {
        return problem(
          path,
          HTTP_STATUS.UNPROCESSABLE_ENTITY,
          AUTH_SETTINGS_ERRORS.LAST_METHOD_REQUIRED,
          "At least one sign-in method must remain enabled",
          PROBLEM_TYPES.VALIDATION,
        );
      }
      if (!body.password) {
        return problem(
          path,
          HTTP_STATUS.UNPROCESSABLE_ENTITY,
          AUTH_SETTINGS_ERRORS.PASSWORD_REQUIRED,
          "Password sign-in cannot be turned off",
          PROBLEM_TYPES.VALIDATION,
        );
      }
      if (body.google && !MOCK_GOOGLE_CONFIGURED) {
        return problem(
          path,
          HTTP_STATUS.UNPROCESSABLE_ENTITY,
          AUTH_SETTINGS_ERRORS.PROVIDER_NOT_CONFIGURED,
          "Sign-in provider is not configured",
          PROBLEM_TYPES.VALIDATION,
        );
      }
      if (body.expectedRevision !== revision) {
        return problem(
          path,
          HTTP_STATUS.CONFLICT,
          AUTH_ERRORS.AUTH_SETTINGS_CONFLICT,
          "Sign-in settings changed concurrently",
        );
      }
      revision += 1;
      updatedAt = new Date().toISOString();
      updatedBy = MOCK_ACTOR;
      MOCK_APP_CONFIG.authMethods = { password: body.password, google: body.google };
      selfTeaching = body.selfTeaching ?? selfTeaching;
      history.push({
        revision,
        password: body.password,
        google: body.google,
        selfTeaching,
        reason: body.reason.trim(),
        changedBy: MOCK_ACTOR,
        changedByName: MOCK_ACTOR_NAME,
        changedAt: updatedAt,
      });
      return json(view());
    },
  },
];
