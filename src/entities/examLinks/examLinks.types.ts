import type { components } from "@/shared/api/generated/openapi";

type Schemas = components["schemas"];

/** A round's current link, as its teacher reads it. */
export type RoundLink = Schemas["RoundLinkView"];
/** What a person finds behind a link before taking the exam. */
export type ExamLink = Schemas["ExamLinkView"];
export type GuestDetails = Schemas["CreateGuestRequest"];
export type ExamLinkState = ExamLink["state"];
export type ExamLinkViewer = ExamLink["viewer"];
