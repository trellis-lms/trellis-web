import { ApiError } from "@/shared/api/apiError";
import { DEVICE_CONFLICT_CODES, type DeviceConflictCode } from "./examAttempts.constants";

/** The device conflict `error` reports, if it is one. */
export const deviceConflictOf = (error: unknown): DeviceConflictCode | undefined =>
  ApiError.is(error) ? DEVICE_CONFLICT_CODES.find((code) => code === error.code) : undefined;
