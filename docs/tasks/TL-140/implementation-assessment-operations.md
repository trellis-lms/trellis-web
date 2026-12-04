# TL-140 — Assessment delivery mock implementation

Owner authorized implementation on 2026-12-04. Source baseline: `955c496`.
AO-0 defines typed sessions, participants, independent disclosure policies, revisioned releases,
receipts and lifecycle actions. Selectors validate frozen published source references, enrollment,
teaching scope and actual submission ownership. Reader can inspect scoped rosters; delegated grading
alone never grants session access. Only the Instructor persona manages sessions.

## Explicit sample policy decisions

- UTC dates are displayed explicitly. Lifecycle changes are commands, never inferred from the browser clock.
- After an attempt starts, mode, timing, audience and pinned source remain locked. A new delivery is required.
- Close/cancel/archive refuse in-progress attempts. No automatic attempt cancellation or permanent deletion.
- Scores, responses, keys and explanations have independent rules. Exam keys/explanations wait until close.
- Provisional grades cannot release. Effective grade is the latest existing rubric grade; its signature is
  captured at release. A correction makes the earlier release unavailable until reviewed and released again.
- Offline operations use approved stable sample references only, atomically; no OCR, upload or second scorer.
- No public entitlement link, learner leaderboard, app-only toggle, password entry policy or automatic monitoring.

These are explicit mock presets, not approved runtime policies or backend/security contracts. Authored
content remains in its authored language; changing UI locale does not translate stored documents.

## Checkpoints

| Checkpoint    | Repository status                                   | Evidence / commits                                        |
| ------------- | --------------------------------------------------- | --------------------------------------------------------- |
| AO-0 / TL-140 | Typed graph and read/ownership boundary implemented | This change; TypeScript/lint verification follows         |
| AO-1 / TL-142 | In progress                                         | Settings, source selection, preflight and lifecycle       |
| AO-2 / TL-143 | Pending                                             | Scoped roster, sharing, restriction and aliases           |
| AO-3 / TL-144 | Pending                                             | Result release, projection and existing grade adjustments |
| AO-4 / TL-145 | Pending                                             | Approved offline staging, receipts and report             |
| AO-5 / TL-146 | Pending                                             | Accessible insights/activity and archive                  |
