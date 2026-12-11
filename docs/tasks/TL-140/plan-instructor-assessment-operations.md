# TL-140 — Instructor assessment delivery and exam operations

Jira: [TL-140 — [FE] Instructor assessment delivery and exam operations](https://tama-nguyen.atlassian.net/browse/TL-140).

2026-12-04. Owner requested this extension from four assessment-management screenshots.
Status: **planned, not implemented**; Jira To Do verified today. Source baseline: web `f149576`.
This plan adds a feature to Instructor under [TL-5 — Assessment & Grading](https://tama-nguyen.atlassian.net/browse/TL-5).
It does not introduce a backend module, replace the existing assessment engine, or reopen completed
mock checkpoints as if their original scope had failed. Screenshots are capability references, not
approved policies, data fixtures or a visual style to copy.

## 1. Product boundary and existing work

The current Instructor mock already has five question types, assessment drafts, pinned question
revisions, rehearsal, submitted-attempt review, delegated manual grading and local activity.
`AssessmentSettings` contains only duration, maximum attempts and one feedback policy. A teaching
group/course assignment is not an assessment delivery session. A submission detail is not a roster
covering everyone assigned to take an assessment.

| Existing surface                                                             | Reuse                                                             | Missing extension                                                                           |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `studio/questions/AssessmentCatalogPage.tsx`, `InstructorAssessmentPage.tsx` | Assessment definition, lesson relationship and revision authoring | A separate delivery/session linked to a frozen assessment version                           |
| `AssessmentSettingsDialog.tsx`, `assessmentReview.types.ts`                  | Duration, attempt count, sample feedback settings                 | Open/close window, mode, audience, lifecycle and separate release rules                     |
| `studio/grading/AssessmentAttemptReview.tsx`                                 | Actual frozen responses and provisional totals                    | Roster, participation states, release/correction impact and links back to the session       |
| `studio/grading/SubmissionGradingEditor.tsx`                                 | Delegation checks, rubric, reasons and append-only adjustments    | Preview affected attempts for an operational correction; no second grading engine           |
| `studio/groups/*`, `studio/students/*`                                       | Course/group assignment, scoped learner identity and admission    | Eligibility specifically for one delivery; assessment restriction is not account suspension |
| `studio/activity/InstructorActivityPage.tsx`                                 | Actor, resource, reason and committed local mutation history      | Filter by delivery and include these new permitted actions                                  |

The original [Instructor completion amendment](../TL-3/plan-instructor-completion.md) remains the
scope of I0–I8. [TL-141 rich text authoring](https://tama-nguyen.atlassian.net/browse/TL-141) is a separate
shared feature used for assessment instructions, course descriptions and lesson content.

## 2. User journey and information architecture

Instructor chooses an existing assessment → creates a delivery draft → selects eligible classes or
learners → configures timing and feedback → reviews an impact summary → publishes the sample
session → monitors participation → opens a real attempt for manual review → previews what each
eligible learner may see → releases permitted results → archives the session with history intact.

Suggested new routes, to validate against current routing before implementation:

- `/studio/assessment-sessions`: searchable list by course, mode, lifecycle and attention needed.
- `/studio/assessment-sessions/[sessionId]`: overview and roster, with actions appropriate to state.
- `.../[sessionId]/settings`: grouped configuration and publish preflight.
- `.../[sessionId]/results`: release rules, provisional/final totals and correction previews.
- `.../[sessionId]/offline`: staged sample import, page/identity mapping and reconciliation.
- `.../[sessionId]/insights`: participation, permitted score summaries and session activity.

These extend the current protected Studio route group, mock guard and shell. Links to existing
question/attempt/submission details validate the real referenced IDs and current scope. Unknown,
archived-inaccessible and foreign IDs use the same unavailable screen without revealing names.
Only implemented destinations become links; future navigation stays inert.

On a phone, the session header stacks; its metadata is concise and expandable. Session sections use
a Menu/Selector when they cannot fit, with the existing right-side mobile Menu for global navigation.
No horizontal page or tab-strip scrolling. Dense roster data uses rows with avatar/name, status,
relevant time and a per-row Menu. Desktop tables and mobile rows share the same selection scope.
Filters, bulk actions, summary counts and full names must remain usable at 375px and long translations.

## 3. Proposed state and policy model

This is a typed fixture graph, not a schema or API contract. Confirm product policy before integration.

| Object                        | Owns                                                                                                                 | Must preserve                                                                                |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Assessment definition/version | Frozen question references, maximum points, scoring and attempt policy                                               | Existing published versions and historical answer keys                                       |
| Delivery session              | Course/version reference, exam/practice mode, named audience, UTC window, timezone, instructions and policy revision | Existing attempts keep their accepted policy/deadline references                             |
| Participant                   | Stable learner/enrollment reference, class membership, eligibility/restriction and optional admission-code alias     | Display names/email/seat numbers never establish ownership                                   |
| Attempt/result                | Start/submission state, frozen responses, recorded and effective grade                                               | No overwrite or silent reassignment of history                                               |
| Release record                | What may be shown, to whom, under which policy and when                                                              | Score, submitted answers, correct answers and explanations are independent disclosures       |
| Offline staging batch         | Stable package/page/participant/attempt mappings and validation outcomes                                             | No apply while mapping is ambiguous; retries do not duplicate grades                         |
| Activity                      | Permitted committed transition, actor, resource, reason, time and correlation reference                              | Failure/rollback creates no false success; no secrets, answer keys or sensitive body payload |

Proposed delivery lifecycle: draft → scheduled/open → closed → archived. Cancel is a separate
transition requiring active-attempt impact review. Do not silently infer lifecycle from a browser
clock or animate operational work as though a backend had completed it. Scenario controls expose
sample time and outcomes separately from product actions. Settings changes do not reset timers.

Participation statuses distinguish not started, in progress, submitted, awaiting manual grading,
ready for release, released, restricted, absent and invalidated. Missing/absent/restricted is not
score zero. Some states are orthogonal flags; finalize the product vocabulary before representing
them as one mutually exclusive enum.

## 4. Functional requirements

### 4.1. Configuration and audience

Support exam/practice presets without promising stronger security merely from the label. Configure
name, purpose/instructions, optional pre-start notice and displayed paper-header metadata, pinned
assessment, duration, attempt limit and open/close dates with a
visible timezone. Use an explicit unlimited choice; the meaning of zero in the reference product is
not a Trellis contract. Class and individual assignment resolve to eligible enrolled learners;
show who is included/excluded and why. Broad audience means authorized eligible learners, not
anonymous access or automatic enrollment. Reuse course language/framework/level metadata; optional
subject/grouping requires a real Trellis use case, not a hardcoded school-grade list from the reference.
Rich instructions/notices consume TL-141 and must not expose author-only solutions.

Preflight checks missing questions, unavailable version/resources, invalid dates, empty audience,
invalid limits and incompatible release policies. Save failure retains draft. Revision conflicts
show current values and an explicit reconcile step. Once attempts exist, changing windows, duration,
audience, version or mode requires an impact preview and a product-approved change rule. The
reference's extension-only rule is a candidate decision, not an established global rule.

### 4.2. Roster, sharing and eligibility

Overview answers: who has not started, who is working, which submissions need grading and which
results are ready to release. Counts come from the same fixture graph as the visible rows and carry
sample freshness. Search/sort/filter by permitted learner identity, group, status and optional
admission alias. Do not invent phone-number collection just because the screenshot can search it.

Select-all states whether it covers visible rows or all filtered matches. Bulk confirmation lists
scope and consequences; recheck selection/revisions at apply, and explain partial/stale failures.
Open existing attempt/submission screens rather than duplicating them.

Sharing supports a protected session link, copy feedback and a QR preview. Neither link nor QR
contains answers, password or PII, and possession never bypasses entitlement/revocation. No email,
SMS or public-link grant is implied. Restrict/restore access applies only to this session, needs
reason and impact review, and preserves submitted work; delegated grading does not grant roster or
restriction authority.

Access-code, extra identity fields, shared-computer logout and focus-loss signals are separately
labelled sample policies. No real credential entry, account logout, camera/microphone/device
tracking or automatic disciplinary action. A lost-focus signal needs human context and is not
proof of cheating. App-only exams are deferred until Trellis has a supported application and
server-enforced policy; do not add a working-looking toggle now.

### 4.3. Results, answer visibility and corrections

Configure score visibility separately from submitted answers, correct answers and explanations.
Policies may include hidden, after final grading, after the session closes and a sample score
threshold. Define closing precisely; “after everyone finishes” cannot depend on absent learners
indefinitely. Manual responses keep totals provisional until grading is final. Threshold decisions
use an explicitly chosen finalized effective score, not an incomplete total. Hiding correct answers
for wrong responses changes feedback only, never scoring.

Show an authorized Learner preview of each policy, with no key for an active/unreleased attempt.
Publication/release is a separate confirmed action with scope and audit. Correction/regrade previews
old/new totals and affected attempts, uses a reason, preserves original scores and appends a new
adjustment. Choice of best/latest attempt, appeal, rounding and scale conversion remain decisions;
never copy an unsupported rule from the reference. Invalidating a result is an audited status, not
physical deletion. Do not build a second automated grading engine under a “recalculate” button.

### 4.4. Offline and scanned submissions

Use approved sample files/packages only: select → validate → map pages and participants → review
sample suggestions → confirm applicable changes → show local receipt/history. No upload, camera,
OCR/AI call, secret answer sheet or real output delivery. Missing pages, unsupported files,
unmatched/duplicate/ambiguous identity and insufficient evidence are distinct blocked states.

Map to stable learner, enrollment, assessment version and attempt IDs. An admission-code change
updates an alias with history; it cannot transfer ownership of a grade. Any actual reconciliation
needs a separately authorized reviewed workflow, never a name-string match. Reapplying one batch
must be a no-op/receipt, with declared atomic or partial-apply semantics and retained staging on
failure. QTI question import (TL-60) is not offline student-answer import.

Export/print/return-results are clearly marked sample previews. When implemented, enforce scoped
export, avoid answer keys/unneeded personal fields, and escape CSV formula-like cells. Real file
handling, storage, retention and result delivery require subsequent approved contracts/policies.

### 4.5. Insights, activity and archival

Offer participation counts, pending manual work, score distribution and accessible table/text
alternatives. Explain denominator, effective-score selection and sample freshness; insufficient
results is not a fabricated chart. Reuse TL-56 analytics concepts and Instructor activity rather
than an Admin audit explorer.

A learner-visible leaderboard stays off in the preset until audience/privacy, naming, ties and
multiple-attempt policies are approved. Instructor-only class statistics are a different view.
No global rankings or punitive automated decisions. Archive/cancel requires confirmation, reason
and active-attempt impact; preserves history. Retention, restore and irreversible deletion are
separate unresolved policies, not a destructive mock shortcut.

## 5. Checkpoints and ticket ownership

| Checkpoint | Jira                                                      | Reviewable output and pass condition                                                                                                                                   |
| ---------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AO-0       | TL-140                                                    | Confirm source graph and open policies, fixture states, capability/scope matrix, route contract and no regressions to existing assessment/version/grading flows        |
| AO-1       | [TL-142](https://tama-nguyen.atlassian.net/browse/TL-142) | Session draft/settings, exam/practice presets, time/audience controls, publish preflight and active-attempt impact; invalid scope/date/version and stale edits blocked |
| AO-2       | [TL-143](https://tama-nguyen.atlassian.net/browse/TL-143) | Participant workspace, filter/selection, protected sharing/QR and scoped restriction/restore; no cross-course data or link-as-access bypass                            |
| AO-3       | [TL-144](https://tama-nguyen.atlassian.net/browse/TL-144) | Separate result/answer policies, authorized preview/release and traceable corrections; no early key leak, overwritten grade or provisional pass/fail                   |
| AO-4       | [TL-145](https://tama-nguyen.atlassian.net/browse/TL-145) | Offline staging, explicit identity/page matching, import receipt and report preview; ambiguity/duplicate/failure cannot assign a wrong grade                           |
| AO-5       | [TL-146](https://tama-nguyen.atlassian.net/browse/TL-146) | Accessible session insights/activity and safe archival; state counts, denominator and audit agree with prior checkpoints                                               |

Implementation order: AO-0 → AO-1 → AO-2 → AO-3 → AO-4 → AO-5. AO-1 starts with plain instructions
until TL-141's editor is ready, or consumes its completed adapter; no separate editor implementation
inside this feature. Each checkpoint commits production UI and matching review fixes by its ticket
only after passing checks. Branch/PR creation is a later implementation step, not part of this
planning update. Keep history already pushed intact.

Within the Instructor sequence these are new **I11** checkpoints. **I10** is the separate TL-141
editor. Learner L0/L1 are complete (`21d3ee2`, `2e24aa1`, `f149576`); L2–L5 remain planned. This
planning amendment does not silently implement/reorder them or revive deferred Admin P6.

## 6. UI engineering and verification

Use `app → features → entities → shared → ui`: typed mock constants/types/fixtures/selectors/local
transitions under `entities/instructor`, capability folders under `features/learning/studio`
(e.g. `sessions`, `participants`, `results`, `offline`), and thin routes. Do not grow one catch-all
page/provider or scatter files at the Studio root. Keep Instructor answer-bearing fixtures and
heavy editor/import dependencies out of learner/search bundles. No new endpoint, hand-edited
contract, browser storage or runtime authorization change in the mock checkpoint.

Use existing Astryx controls and semantic tokens; neutral surfaces and a restrained brand accent.
All user-facing chrome is vi/en/zh, fixture content retains its authored language. At each checkpoint
verify loading, empty, error/retry, unavailable and ready; allowed/reader/delegated/foreign/no-access
personas; double submit, failure, conflict, revoked access, reset and delayed-action invalidation.
Check 375px, tablet and desktop, long names, mobile Menu, dark/light, keyboard and dialog focus.
Inspect actual column widths, not only page overflow. Shared header/sidebar remain usable while
content scrolls. No paid-course/points/VIP UI.

Run Prettier and all FE gates without increasing bundle budgets; Astryx doctor must have no failure.
T5 remains unchanged: existing tooling tests, no new feature tests without a separate owner request.
Mock checks do not satisfy runtime Jira DoD. Before integration, define server-side scoped
permissions, authoritative timing, transactional grading/audit/idempotency, safe storage/media and
applicable automated regression suites through their owning tasks.

## 7. Decisions to resolve before implementation/integration

- Exam versus practice presets, allowed unlimited limits, timezone and late/extension/cancellation rules.
- Eligibility after class membership/enrollment changes and the meaning of optional admission aliases.
- Separate manage-session, view-participants, restrict, release, adjust, export and archive authorities;
  current broad mock capabilities are not a production permission catalog.
- Release schedules, final/effective-score definition, thresholds, appeals and correction authority.
- Offline formats, page ownership, confidence requirements, matching review and atomicity.
- Shared-computer/access-code/identity/focus-loss behavior; unsupported app-only capability stays deferred.
- Ranking audience/privacy and archival/restore/retention. No irreversible deletion is approved.

## Completion amendment — 2026-12-05

The owner confirmed mock-only scope, closed Student L0–L1 and prioritized Instructor completion.
AO-0–AO-5 now have their mock implementations in the [current record](implementation-assessment-operations.md).
The source gap table above is historical context. Chosen sample policies are documented there;
advanced reference-product capabilities remain deferred rather than becoming mandatory scope.
Settings includes independent disclosure rules before creation, audience search/select-visible and
configuration preview. Mode/source changes require explicit review. Archival blocks unfinished grading
and eligible results awaiting release. Full Student delivery and L2–L5 stay in their owning later phase.
