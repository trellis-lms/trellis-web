/** The day the current text of both pages took effect. Change it with any change to their meaning. */
export const LEGAL_VERSION_DATE = "2026-12-29";

export const LEGAL_DOCUMENTS = { PRIVACY: "privacy", TERMS: "terms" } as const;
export type LegalDocument = (typeof LEGAL_DOCUMENTS)[keyof typeof LEGAL_DOCUMENTS];
