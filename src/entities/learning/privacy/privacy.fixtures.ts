import { LEARNER_PRIVACY_STATES as S, PRIVACY_KINDS as K } from "./privacy.constants";
import { LEARNER_IDENTITIES as I } from "../preview/learnerPreview.constants";
import type { LearnerPrivacyRequest } from "./privacy.types";
/** Read-only timeline examples; completed never triggers a download or deletes learning records. */
export function createPrivacyRequests(): LearnerPrivacyRequest[] {
  return [
    {
      id: "privacy-review",
      ownerId: I.learner.id,
      kind: K.DELETE,
      scope: "tutor",
      note: "",
      state: S.REVIEW,
      at: "2026-11-28T02:00:00Z",
      timeline: [
        { state: S.REQUESTED, at: "2026-11-28T02:00:00Z" },
        { state: S.REVIEW, at: "2026-11-29T02:00:00Z" },
      ],
    },
    {
      id: "privacy-failed",
      ownerId: I.learner.id,
      kind: K.EXPORT,
      scope: "tutor",
      note: "",
      state: S.FAILED,
      at: "2026-11-26T02:00:00Z",
      timeline: [
        { state: S.REQUESTED, at: "2026-11-26T02:00:00Z" },
        { state: S.PROCESSING, at: "2026-11-27T02:00:00Z" },
        { state: S.FAILED, at: "2026-11-28T02:00:00Z" },
      ],
    },
    {
      id: "privacy-policy",
      ownerId: I.learner.id,
      kind: K.DELETE,
      scope: "voice",
      note: "",
      state: S.POLICY,
      at: "2026-11-28T02:00:00Z",
      timeline: [
        { state: S.REQUESTED, at: "2026-11-28T02:00:00Z" },
        { state: S.POLICY, at: "2026-11-28T03:00:00Z" },
      ],
    },
    {
      id: "privacy-processing",
      ownerId: I.learner.id,
      kind: K.EXPORT,
      scope: "practice",
      note: "",
      state: S.PROCESSING,
      at: "2026-12-01T02:00:00Z",
      timeline: [
        { state: S.REQUESTED, at: "2026-12-01T02:00:00Z" },
        { state: S.PROCESSING, at: "2026-12-02T02:00:00Z" },
      ],
    },
    {
      id: "privacy-retention",
      ownerId: I.learner.id,
      kind: K.DELETE,
      scope: "all",
      note: "",
      state: S.HOLD,
      at: "2026-11-25T02:00:00Z",
      timeline: [
        { state: S.REQUESTED, at: "2026-11-25T02:00:00Z" },
        { state: S.HOLD, at: "2026-11-26T02:00:00Z" },
      ],
    },
    {
      id: "privacy-completed",
      ownerId: I.learner.id,
      kind: K.EXPORT,
      scope: "voice",
      note: "",
      state: S.COMPLETED,
      at: "2026-11-20T02:00:00Z",
      timeline: [
        { state: S.REQUESTED, at: "2026-11-20T02:00:00Z" },
        { state: S.COMPLETED, at: "2026-11-22T02:00:00Z" },
      ],
    },
    {
      id: "privacy-rejected",
      ownerId: I.otherLearner.id,
      kind: K.DELETE,
      scope: "tutor",
      note: "",
      state: S.REJECTED,
      at: "2026-11-20T02:00:00Z",
      timeline: [
        { state: S.REQUESTED, at: "2026-11-20T02:00:00Z" },
        { state: S.REJECTED, at: "2026-11-22T02:00:00Z" },
      ],
    },
  ];
}
