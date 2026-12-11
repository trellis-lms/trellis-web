import type {
  PRIVACY_KINDS,
  PRIVACY_SCOPES,
  LEARNER_PRIVACY_STATES,
  PRIVACY_ACTIONS,
} from "./privacy.constants";
export type PrivacyKind = (typeof PRIVACY_KINDS)[keyof typeof PRIVACY_KINDS];
export type PrivacyScope = (typeof PRIVACY_SCOPES)[number];
export type LearnerPrivacyState = (typeof LEARNER_PRIVACY_STATES)[keyof typeof LEARNER_PRIVACY_STATES];
export type LearnerPrivacyRequest = {
  id: string;
  ownerId: string;
  kind: PrivacyKind;
  scope: PrivacyScope;
  note: string;
  state: LearnerPrivacyState;
  at: string;
  timeline: { state: LearnerPrivacyState; at: string }[];
};
export type PrivacyCommand = {
  kind: typeof PRIVACY_ACTIONS.REQUEST;
  requestKind: PrivacyKind;
  scope: PrivacyScope;
  note: string;
  confirmed: boolean;
};
