# TL-3 — Integration previews and completion checkpoint

Jira owner: [TL-3](https://tama-nguyen.atlassian.net/browse/TL-3).
Related: [TL-60](https://tama-nguyen.atlassian.net/browse/TL-60), [TL-61](https://tama-nguyen.atlassian.net/browse/TL-61).
2026-12-03. QTI and LTI remain metadata/fixture rehearsals, not working integrations.

The question bank links to a package review page: choose a course and valid/missing-mapping/
unsupported sample, inspect rows, supply a reason and explicitly confirm. Invalid packages block
all imports. A valid sample adds independent editable draft questions atomically and preserves old
question/assessment revisions. Repeating the same course/package is a no-op. Failure leaves staging
input intact. There is no archive upload/parser, export or standards-compliance claim.

Each lesson draft exposes an approved-tool picker filtered to its course scope. Saving a link checks
teaching permission, draft, lesson, approved tool, revision and confirmation; no secret settings or
external navigation exist. Published views cannot mutate draft links. The untrusted-launch scenario
shows denied state without opening another site. This is not evidence of a runtime OIDC/LTI validator.

Browser verification imported the valid two-question sample, verified success, selected missing
mapping and observed disabled import, linked the approved sample tool to a draft lesson and observed
the denial scenario. Course page stayed within the 375px viewport. Source review covered duplicate
package prevention, scope/capabilities, complete-package validation and pending/failure handling.

Final gate passed for the complete UI: contract checks, typecheck, lint with zero warnings, Prettier,
76 tooling tests, en/vi/zh parity (2,535 keys), production build and unchanged bundle budgets with
zero hard failures. Astryx doctor had zero failures (one source-purity warning). Production client
manifest audit found three Instructor answer-bearing chunks and none in the 12 Learner/search
initial bundles examined. No feature tests under T5; no generated, API/backend, auth-token or Jira edits.
All courses are free and no payment, pricing or upgrade UI was added. Admin P6 remains deferred.

Commits: `0e1dc4d` (TL-60), `9ed44c5` (TL-61). I0–I8 mock UI checkpoints are complete. Completion
means reviewable local UI, not Jira Done or production integration; remaining policy decisions in the
original plan remain relevant before runtime implementation.
