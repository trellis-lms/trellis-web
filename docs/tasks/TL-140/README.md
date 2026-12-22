# TL-140 — [FE] Instructor assessment delivery and exam operations

Jira: [TL-140](https://tama-nguyen.atlassian.net/browse/TL-140), **To Do**, re-read 2026-12-05.
Parent: [TL-5 — [EPIC-04] Assessment & Grading](https://tama-nguyen.atlassian.net/browse/TL-5).
Repository status: **AO-0–AO-5 mock UI delivered** on `feat/TL-140-instructor-completion`.
Owner priority: close existing Student L0–L1; complete Instructor configuration; Student L2–L5 later.
No backend, contracts, database, real examination, upload, grading service or external publication.

| Document                                                               | Purpose/current status                                                                      | Affected modules/contracts                                                                                          | Relevant commits                                                           |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| [Assessment operations plan](plan-instructor-assessment-operations.md) | Current I11/AO scope; completed for the selected sample policies                            | Studio sessions/participants/results/offline/insights, local fixture transitions, vi/en/zh; no contracts            | Plan `cf7caef`; graph `2e361cf`; AO-1 `e2b841b`; completion in this change |
| [Implementation record](implementation-assessment-operations.md)       | Current decisions, completed checkpoints, browser evidence and explicitly deferred features | Instructor entity graph, shared editor consumers, route guard, Webpack icon sharing; no contracts                   | Baseline `955c496`; AO-1 `e2b841b`; completion branch above                |
| [Source organization](../../guide/source-organization.md)              | Current capability map and prevention rules, owner-requested follow-up                      | Instructor/Learning entities, Studio/Learner feature folders, Admin shared, import paths and ESLint placement guard | Completion `6aaf581`; restructuring `3c2f823`                              |

Subtasks, all **To Do** in Jira re-read 2026-12-05: [TL-142](../TL-142/README.md)
configuration, [TL-143](../TL-143/README.md) participants/sharing,
[TL-144](../TL-144/README.md) release/corrections, [TL-145](../TL-145/README.md)
offline reconciliation, [TL-146](../TL-146/README.md) insights/activity/archive.
A mock checkpoint does not complete the backend/integration stories.

Related: [Instructor index](../TL-3/README.md), [rich editor](../TL-141/README.md),
[Student sequence](../TL-9/plan-learner-execution.md).

## Verification — final source tree, 2026-12-05

- Passed: contracts check, TypeScript, zero-warning ESLint, Prettier, 76 existing tooling tests,
  locale parity (3,007 keys), production build and unchanged bundle budget gate.
- Budget result: 2 within budget, 38 soft warnings, **0 hard failures**, 72 new/unbudgeted routes.
  The new shared icon chunk replaces the four previously failing measurements; no limit was raised.
- Astryx doctor for Studio: 12 pass, 1 source-composition warning, **0 failures**. Native semantic
  markup/token utilities remain in this existing area; this is not a zero-warning design audit.
- Manual browser evidence, including 375px, light/dark, vi/en/zh, save/reopen, scoped audience,
  hidden incorrect answers and archived correction/re-release, is in the implementation record.
- No feature tests were added under T5. Backend integration and connected Student examination
  behavior remain future scope, not blockers for this mock checkpoint.

## Source organization follow-up — 2026-12-05

The owner requested capability subfolders and prevention rules. Baseline `49f61b5`:
129 files moved, 780 static/type/dynamic module paths updated across 259 source files.
Instructor's 52 root files now live in ten responsibility folders. Learning entities, mixed
Studio course/assessment files, preview workspaces, Learner pages and Admin shared providers
follow the [current map](../../guide/source-organization.md). Small cohesive modules remain together.

An AST comparison of all 605 existing application source files, normalized only for module
resolution/formatting, verified unchanged application code. No forwarding modules, old-layout
aliases, generated-file edits, route changes or business-state changes were introduced.
`local/source-organization` runs in the existing lint gate; eleven new tooling cases cover both
accepted capability paths and rejected flat root files. AGENTS, mock creation and review rules
now require capability ownership before file creation.

Verification: contracts, TypeScript, zero-warning lint, formatting, locale parity (3,007 keys),
87 tooling tests and production build passed. Bundle result remains 2 within budget, 38 warnings,
0 hard failures and 72 unbudgeted routes; Astryx doctor remains 12 pass, 1 warning, 0 failures.
Browser smoke checked session configuration/rich-editor preview, Admin maintenance, nine-question
bank/new-question form and Student library/review entry. The initial dev smoke encountered a
corrupt generated prerender JSON cache; preserving and regenerating `.next/dev` restored both
routes without source changes. Historical verification paths refer to their original commits.

Student follow-up — owner authorized 2026-12-05: L2–L5 mock practice/Tutor/pronunciation/privacy
now continues on this same branch at the owner's explicit request. See [Student completion and
Instructor consistency](../TL-9/implementation-student-completion.md). This supersedes the former
Student sequencing hold; real examination delivery and cross-provider synchronization remain
outside these practice mock checkpoints.

Unified workflow continuation — owner authorized 2026-12-05: the same branch now carries the first
TL-147 implementation checkpoint. See [business workflow refinement](../TL-147/business-workflow-refinement.md)
for the saved brief, current source changes, verification and exact remaining phases. The earlier
assessment operations checkpoint remains unchanged; connected personal homework is not yet delivered.

**2026-12-22 — historical.** The assessment screens were reorganised around exams and rounds by TL-203 (from `a016853`); offline packages and several operations screens described here are no longer routed. Read [TL-203](../TL-203/business-flows-plan.md) for the current screens before using this document.
