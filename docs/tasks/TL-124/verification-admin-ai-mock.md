# P4 — AI services, spending and tasks

Owner-authorized P4 mock for [TL-132](https://tama-nguyen.atlassian.net/browse/TL-132)
(`[ADM-008] Manage AI provider policies, budgets and usage ledger`) and
[TL-133](https://tama-nguyen.atlassian.net/browse/TL-133)
(`[ADM-009] Inspect agent runs, tool calls and generation jobs`). Jira remains To Do;
this checkpoint concerns fixture UI only. Parent: `8692930`.

## Delivered behavior

Six route shapes under `/[locale]/admin-preview/ai`: providers, provider detail,
budgets, usage, runs and run detail. Provider settings validate supported/allowed models,
retain a reasoned version history and expose managed connection references without keys.
Scoped budget totals derive from the usage ledger, including unsettled reservations.
Retries reserve budget atomically, keep the original model/source, reject duplicate active
or completed attempts and stop at three attempts. Starting work rechecks service, policy,
reservation and spending/resource limits. Pause blocks new work; existing work can settle.
Queued cancellation releases its hold; running cancellation retains the hold until one-time
reconciliation. Completion yields a draft, never approval or publication.

Capability checks apply inside transitions as well as controls; scope filters apply to reads.
Dashboard and audit consume the same model. Technical identifiers and prompt/tool versions
remain in permission-scoped disclosure. Simulation controls are separate from product actions.

## Verification

- Contracts, typecheck, lint, Prettier, 76 existing tooling tests, locale parity, production
  build and bundle gate passed. Budget gate reports growth/new-route warnings; budgets unchanged.
- Browser opened all six route shapes; en/vi/zh copies rendered. Checked 375px layout and dark
  appearance, with table overflow contained and primary navigation in the right-side Menu.
- Exercised policy save/history, retry reservation, start, running cancellation, settlement,
  unchanged failed attempt history, exhausted-budget rejection and preserved reason/confirmation.
- Organization administrator saw Academy only, without budget edits or pause controls.
- Existing root theme-script warning occurs when switching locales. Fixture schema changes
  during HMR require reload; reloaded fixture rendered successfully.

All USD amounts, resource units, connection checks and results are synthetic. No AI provider,
billing, secret store, worker, persistent authorization or publication integration is implemented.
Feature tests were not added under the repository's T5 policy.
