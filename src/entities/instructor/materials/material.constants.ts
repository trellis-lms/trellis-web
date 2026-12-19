export const MATERIAL_STATES = { PENDING: "pending", APPROVED: "approved", REJECTED: "rejected" } as const;
export const MATERIAL_SCANS = { CLEAN: "clean", PENDING: "pending", BLOCKED: "blocked" } as const;
export const MATERIAL_LICENSES = { PERMITTED: "permitted", UNKNOWN: "unknown" } as const;
export const MATERIAL_SAMPLE_IDS = {
  CLEAN: "clean",
  SCAN: "scanPending",
  RIGHTS: "unknownRights",
  BLOCKED: "unsupported",
} as const;
export const MATERIAL_MAX_BYTES = 20 * 1024 * 1024;

export const MATERIAL_PDF_MIME = "application/pdf";
