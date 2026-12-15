# TL-115 — [QA] Validate native sign-in integration end to end

Jira: [TL-115](https://tama-nguyen.atlassian.net/browse/TL-115). Jira was not updated by this work.
Status observed 2026-12-15: e2e specs rewritten, review fixes applied, re-run green (12/12) against a fresh isolated real backend; commands to reproduce are in the evidence. The
branch `feat/TL-115-native-sign-in-e2e` is cut from `main` (after the sprint PRs merged) and pushed; no
Jira comment (the owner has not authorized Jira writes). Results below were recorded on the sprint branch with the same code.
Verifies TL-114 ([plan, section 4](../TL-114/plan-native-session-bff.md)).

| Document                               | Purpose / current status                                                     | Affected areas                                                                                                                    | Relevant commit |
| -------------------------------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| [Evidence](evidence-native-sign-in.md) | Per-case expected and actual result, environment, cookie size, defects; done | `e2e/tests/auth/native-lifecycle.spec.ts`, `e2e/tests/auth/mock-session.spec.ts`, `e2e/pages`, `e2e/data`, `playwright.config.ts` | see `git log`   |
