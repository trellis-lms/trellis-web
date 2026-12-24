import { AUDIT_AGGREGATE_MAINTENANCE } from "@/entities/audit/audit.constants";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { MAINTENANCE_LIMITS, MAINTENANCE_PATH } from "@/entities/maintenance/maintenance.constants";
import type { MaintenanceUpdate, MaintenanceView } from "@/entities/maintenance/maintenance.types";
import { HTTP_METHODS, HTTP_STATUS, PROBLEM_TYPES } from "@/shared/constants/http";
import { recordAuditEvent } from "./audit.handlers";
import { guard } from "./guard";
import { json, problem, type MockRoute } from "./router";

const VALIDATION_FAILED = "VALIDATION_FAILED";
const MAINTENANCE_CONFLICT = "MAINTENANCE_CONFLICT";

// In memory, like the backend's singleton row: reloading the page keeps it, restarting the dev server resets it.
let state: MaintenanceView = {
  enabled: false,
  title: "",
  message: "",
  version: 1,
  updatedAt: new Date().toISOString(),
};

function isUpdate(value: unknown): value is MaintenanceUpdate {
  if (typeof value !== "object" || value === null) return false;
  return (
    typeof Reflect.get(value, "enabled") === "boolean" &&
    typeof Reflect.get(value, "title") === "string" &&
    typeof Reflect.get(value, "message") === "string" &&
    typeof Reflect.get(value, "expectedVersion") === "number"
  );
}

export const maintenanceRoutes: MockRoute[] = [
  { method: HTTP_METHODS.GET, pattern: MAINTENANCE_PATH, handler: () => json(state) },
  {
    method: HTTP_METHODS.PUT,
    pattern: MAINTENANCE_PATH,
    handler: async ({ request, path }) => {
      const auth = guard(request, path, PERMISSIONS.MAINTENANCE_MANAGE);
      if ("error" in auth) return auth.error;
      const body: unknown = await request.json();
      if (
        !isUpdate(body) ||
        body.title.length > MAINTENANCE_LIMITS.TITLE ||
        body.message.length > MAINTENANCE_LIMITS.MESSAGE ||
        (body.enabled && !body.message.trim())
      ) {
        return problem(
          path,
          HTTP_STATUS.UNPROCESSABLE_ENTITY,
          VALIDATION_FAILED,
          "Add a message and stay within the limits.",
          PROBLEM_TYPES.VALIDATION,
        );
      }
      if (body.expectedVersion !== state.version) {
        return problem(
          path,
          HTTP_STATUS.CONFLICT,
          MAINTENANCE_CONFLICT,
          "Maintenance settings were changed by someone else",
        );
      }
      const action = state.enabled === body.enabled ? "updated" : body.enabled ? "enabled" : "disabled";
      recordAuditEvent(auth.user.id, `maintenance.${action}`, AUDIT_AGGREGATE_MAINTENANCE, "1");
      state = {
        enabled: body.enabled,
        title: body.title.trim(),
        message: body.message.trim(),
        version: state.version + 1,
        updatedAt: new Date().toISOString(),
      };
      return json(state);
    },
  },
];
