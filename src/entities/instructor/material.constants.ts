export const MATERIAL_STATES = { PENDING: "pending", APPROVED: "approved", REJECTED: "rejected" } as const;
export const MATERIAL_SCANS = { CLEAN: "clean", PENDING: "pending", BLOCKED: "blocked" } as const;
export const MATERIAL_ACTIONS = {
  UPLOAD: "uploadDocument",
  APPROVE: "approveDocument",
  REJECT: "rejectDocument",
  RESUBMIT: "resubmitDocument",
  ATTACH: "attachDocument",
  WITHDRAW: "withdrawLesson",
} as const;
export const MATERIAL_ERRORS = {
  ELIGIBILITY: "materialEligibility",
  STATE: "materialState",
  REQUIRED: "materialRequired",
} as const;
export const MATERIAL_LICENSES = { PERMITTED: "permitted", UNKNOWN: "unknown" } as const;
export const MATERIAL_SAMPLE_IDS = {
  CLEAN: "clean",
  SCAN: "scanPending",
  RIGHTS: "unknownRights",
  BLOCKED: "unsupported",
} as const;
export const MATERIAL_MAX_BYTES = 20 * 1024 * 1024;

export const MATERIAL_PDF_MIME = "application/pdf";
export const MATERIAL_ACCESS_PATHS = ["lesson", "asset", "search", "assistant"] as const;

export const MATERIAL_FILTER_ALL = "all";
