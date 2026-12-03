# TL-3 — Instructor learner management and activity checkpoint

Jira owner: [TL-3](https://tama-nguyen.atlassian.net/browse/TL-3).
Related: [TL-23](https://tama-nguyen.atlassian.net/browse/TL-23), [TL-37](https://tama-nguyen.atlassian.net/browse/TL-37), [TL-130](https://tama-nguyen.atlassian.net/browse/TL-130).
2026-12-03. Owner authorized admission/invitation UI as an extension to the original mock plan.
Instructor admission responsibility remains a sample policy, not an expansion of runtime permissions.
All courses are free. No pricing, payment, subscription or upgrade UI is added.

Scoped roster and actual-ID profiles link teaching groups, course editions, progress and permitted
I4 responses/results. Pending requests support approve/decline; invitations support cancel/resend;
active access supports pause/restore with reason, confirmation, revision checks and preview failures.
Invitations do not send email or activate learning access. Approval adds permitted sample membership;
pausing a roster entitlement does not remove the account, historical membership or existing grades.
Actual Learner runtime access is unchanged because this is session-local Instructor UI only.

Read-only activity filters by course, action and actor/target/reason search. It records successful
preview learner decisions and existing course/question/assignment/grade changes; no answer payloads
are copied into audit records. The page does not claim completeness for every runtime or failed
request. Unauthorized details use the unavailable view and the existing five-state frame.

Browser walkthrough approved Avery Chen, created a Jordan Kim invitation, verified both audit rows,
opened the matching profile and paused access without dropping learning metadata. At 375px a header
compression issue was found and fixed with an explicit identity grid and a separate mobile action
row. Rechecked identity width 198px, viewport 375px with document width 360px. Light/dark were used.
Other actions, scope checks and stale/failure branches were reviewed in source. Locale parity covers
all en/vi/zh keys; no feature tests added under T5.

Full FE gate passed: contracts, typecheck, lint, Prettier, 76 tooling tests, i18n parity (2,391 keys),
production build and unchanged bundle thresholds with zero hard failures. Fixture-provider context
was separated and publication inspector loaded on demand to avoid a bundle-budget regression.
Studio root pages were moved into capability folders with imports updated; the isolated staged
reorganization and context extraction also passed typecheck.

Commits: `b1debe1` (organization), `23cfb95` (context loading), `8eb0cb1` (learner model), `f2678c0`
(activity UI), `cc1c511` (learner UI). Backend/API/generated/auth changes and Jira writes are absent.
