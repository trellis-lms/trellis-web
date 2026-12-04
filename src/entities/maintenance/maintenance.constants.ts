export const MAINTENANCE_STORAGE_KEY = "trellis.preview.maintenance.v1";
export const MAINTENANCE_LIMITS = { TITLE: 120, MESSAGE: 1000, HISTORY: 20 } as const;
export const MAINTENANCE_ERRORS = {
  FORBIDDEN: "forbidden",
  CONFLICT: "conflict",
  REQUIRED: "required",
  STORAGE: "storage",
} as const;
export const MAINTENANCE_ACTIONS = { ENABLED: "enabled", DISABLED: "disabled", UPDATED: "updated" } as const;
