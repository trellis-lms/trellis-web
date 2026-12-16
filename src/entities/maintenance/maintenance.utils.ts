import { ApiError } from "@/shared/api/apiError";
import { isValidationError } from "@/shared/api/errors";
import { HTTP_STATUS } from "@/shared/constants/http";
import { MAINTENANCE_ERRORS } from "./maintenance.constants";

export type MaintenanceErrorKey = (typeof MAINTENANCE_ERRORS)[keyof typeof MAINTENANCE_ERRORS];

/** Maps a failed save to the key of `adminAccess.maintenance.errors.*`. */
export function maintenanceErrorKey(error: unknown): MaintenanceErrorKey {
  if (error instanceof ApiError) {
    if (error.status === HTTP_STATUS.CONFLICT) return MAINTENANCE_ERRORS.CONFLICT;
    if (error.status === HTTP_STATUS.FORBIDDEN) return MAINTENANCE_ERRORS.FORBIDDEN;
  }
  if (isValidationError(error)) return MAINTENANCE_ERRORS.REQUIRED;
  return MAINTENANCE_ERRORS.FAILED;
}
